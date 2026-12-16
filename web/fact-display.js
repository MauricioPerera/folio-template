// A small presentation vocabulary for the example data. Never change a stored value,
// a unit used to calculate discrepancies, or the wording of a free-text condition.
const days=[['día natural','dia corrido','calendar day'],['días naturales','dias corridos','calendar days']]
const plainDays=[['día','dia','day'],['días','dias','days']]
const copies=[['copia','cópia','copy'],['copias','cópias','copies']]
const approval=['desde la aprobación','a partir da aprovação','from approval']
export function factDisplay(lang){
  const i=lang==='pt'?1:lang==='en'?2:0
  const decimals=new Intl.NumberFormat(['es-MX','pt-BR','en-US'][i],{maximumSignificantDigits:21})
  const matches=(pairs,value)=>pairs.some(labels=>labels.includes(value))
  return {
    number:value=>typeof value==='number'?decimals.format(value):value,
    field:(key,fallback=key)=>key==='plazo'?['Plazo','Prazo','Lead time'][i]:
      key==='tiraje'?['Tiraje','Tiragem','Print run'][i]:fallback,
    calendarDays:label=>matches(days,label),
    unit:(label,n)=>{
      const pair=[days,plainDays,copies].find(labels=>matches(labels,label))
      return pair?pair[n===1?0:1][i]:label
    },
    condition:label=>approval.includes(label)?approval[i]:label
  }
}
