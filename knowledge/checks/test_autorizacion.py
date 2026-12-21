import re
import sqlite3
import unittest
from contextlib import closing

from knowledge.checks.support import ordered, read


class Autorizacion(unittest.TestCase):
    def test_solicitud(self):
        """Ejecuta el SQL real de consumo único contra aprobación, caducidad, destino y repetición."""
        sql = re.search(r"prepare\('(DELETE FROM pairing WHERE id=.*?RETURNING id)'\)", read('@src/auth.mjs'))[1]
        with closing(sqlite3.connect(':memory:')) as db:
            db.executescript(read('@schema.sql'))
            db.execute("INSERT INTO pairing VALUES ('x','h','dest','p',1,600,0)")
            args = ('x', 'h', 'dest', 'p', 1, 1)
            self.assertIsNone(db.execute(sql, args).fetchone())
            db.execute("UPDATE pairing SET allowed=1")
            self.assertIsNone(db.execute(sql, (*args[:-1], 600)).fetchone())
            self.assertIsNone(db.execute(sql, ('x', 'h', 'otro', 'p', 1, 1)).fetchone())
            self.assertEqual(db.execute(sql, args).fetchone(), ('x',))
            self.assertIsNone(db.execute(sql, args).fetchone())

    def test_concesion(self):
        """Comprueba con las consultas de Folio que cambiar fecha, destino o permiso invalida la concesión."""
        source = read('@src/suggestions.mjs')
        code = lambda name: re.search(r"const " + name + "=\x60([^\x60]+)\x60", source)[1]
        where = re.search(r"const same='([^']+)'", source)[1]
        select = code('canSuggest').replace('$' + '{same}', where)
        with closing(sqlite3.connect(':memory:')) as db:
            db.execute('PRAGMA foreign_keys=ON')
            db.executescript(read('@schema.sql'))
            db.execute(code('createGrants'))
            db.execute("INSERT INTO connections VALUES ('x','p','dest',1,3)")
            db.execute("INSERT INTO folio_suggestion_grants VALUES ('x','p','dest',3,4)")
            for d, w, t, expected in [('dest', 1, 3, (1,)), ('dest', 1, 5, None),
                                      ('otro', 1, 3, None), ('dest', 0, 3, None)]:
                db.execute('UPDATE connections SET destination=?, can_write=?, created=?', (d, w, t))
                self.assertEqual(db.execute(select, ('x', 'p')).fetchone(), expected)
            db.execute('DELETE FROM connections')
            self.assertEqual(db.execute('SELECT count(*) FROM folio_suggestion_grants').fetchone(), (0,))

    def test_acceso(self):
        """Comprueba el orden de las instrucciones que vinculan aprobación, recurso y permisos en el código del Worker."""
        ordered('@src/auth.mjs', "auth.codeChallengeMethod!=='S256'", "auth.resource!==env.ORIGIN+'/mcp'",
                'clock()+600', 'if(!pending.allowed)', 'RETURNING id', 'if(!used) return failed(',
                'oauth.completeAuthorization(', "userId:'owner'",'metadata:{connection:id},props,revokeExistingGrants:false',
                'INSERT INTO connections', 'accessTokenTTL:3600', "pathname!=='/authorize'", 'return await finish(request,bindings)',
                'catch{return failed(', 'props.project!==env.PROJECT',
                'props.repo!==env.REPO', 'SELECT can_write FROM connections', 'if(!access) return unauthorized()',
                "!!access.can_write&&env.WRITES==='true'&&auth.scope.includes(WRITE)", 'write&&await suggestionAccess(')
