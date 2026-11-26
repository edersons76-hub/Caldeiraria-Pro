const $ = (id) => document.getElementById(id);
const fmt = (value, digits=2) => new Intl.NumberFormat('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value);
const val = (id) => Number($(id).value);

function calculate(){
  const D=val('diameter'), H=val('height'), t=val('thickness'), rho=val('density');
  const L=val('sheetLength'), W=val('sheetWidth'), trim=val('trim'), gap=val('gap');
  const fabrication=$('fabrication').value;
  const inputs=[D,H,t,rho,L,W,trim,gap];
  if(inputs.some(v=>!Number.isFinite(v)) || [D,H,t,rho,L,W].some(v=>v<=0) || trim<0 || gap<0){
    alert('Confira os valores. Dimensões e densidade devem ser maiores que zero; margens e folgas não podem ser negativas.');
    return;
  }
  const usableL=L-2*trim, usableW=W-2*trim;
  if(usableL<=0 || usableW<=0){alert('A margem/recorte é maior que a dimensão útil da chapa.');return;}

  const circumference=Math.PI*D;
  const shellArea=circumference*H/1e6;
  const sheetArea=usableL*usableW/1e6;
  const linearRequired=circumference + gap; // allowance simplificada para emenda longitudinal
  let courses=[];
  let remaining=H;
  let courseNo=1;
  let totalSheets=0;
  let usedArea=0;

  // A altura de cada virola é limitada pela menor dimensão útil da chapa.
  // O comprimento desenvolvido é dividido em segmentos conforme o comprimento útil.
  const courseHeight=Math.min(usableW,usableL);
  const circumferenceCapacity=Math.max(usableL,usableW);
  while(remaining>0.0001 && courseNo<1000){
    const courseH=Math.min(courseHeight,remaining);
    const segments=Math.ceil(linearRequired/circumferenceCapacity);
    const allocated=segments;
    const developed=linearRequired;
    const courseUsedArea=courseH*developed/1e6;
    totalSheets+=allocated;
    usedArea+=courseUsedArea;
    courses.push({n:courseNo,h:courseH,dev:developed,sheets:allocated});
    remaining-=courseH;
    courseNo++;
  }

  // A contagem é uma estimativa de peças retangulares por virola.
  // A orientação da chapa pode ser ajustada conforme o plano real de corte.
  const purchasedArea=totalSheets*(L*W)/1e6;
  const purchasedWeight=totalSheets*(L*W/1e6)*t/1000*rho;
  const finishedWeight=shellArea*t/1000*rho;
  const scrap=Math.max(0,purchasedArea-shellArea);
  const utilization=purchasedArea>0 ? shellArea/purchasedArea*100 : 0;

  $('sheets').textContent=totalSheets+' un.';
  $('weight').textContent=fmt(finishedWeight,1)+' kg';
  $('utilization').textContent=fmt(utilization,1)+'%';
  $('scrap').textContent=fmt(scrap,2)+' m²';
  $('circumference').textContent=fmt(circumference,1)+' mm';
  $('shellArea').textContent=fmt(shellArea,3)+' m²';
  $('purchasedArea').textContent=fmt(purchasedArea,3)+' m²';
  $('usedArea').textContent=fmt(shellArea,3)+' m²';
  $('purchasedWeight').textContent=fmt(purchasedWeight,1)+' kg';
  $('courses').innerHTML=courses.map(c=>`<tr><td>${c.n}</td><td>${fmt(c.h,0)}</td><td>${fmt(c.dev,1)}</td><td>${c.sheets}</td></tr>`).join('');
  $('status').textContent=utilization>=80?'Bom aproveitamento':utilization>=60?'Aproveitamento moderado':'Rever plano de corte';
  $('results').classList.add('visible');
  $('results').scrollIntoView({behavior:'smooth',block:'start'});
}

function reset(){
  const defaults={diameter:6000,height:6000,thickness:6.3,density:7850,fabrication:'rolled',sheetLength:6000,sheetWidth:1500,trim:0,gap:0};
  Object.entries(defaults).forEach(([id,v])=>$(id).value=v);
  $('results').classList.remove('visible');
}
$('calculate').addEventListener('click',calculate);
$('reset').addEventListener('click',reset);
