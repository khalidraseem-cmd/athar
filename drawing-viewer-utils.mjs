export const drawingKind=name=>/\.pdf$/i.test(name)?'pdf':/\.dwg$/i.test(name)?'dwg':/\.(png|jpe?g|webp)$/i.test(name)?'image':'unsupported';
export const clampZoom=value=>Math.min(6,Math.max(.25,Number(value)||1));
export function canvasSize(width,height,dpr=1){
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Invalid drawing dimensions');
  const ratio=Math.min(Math.max(1,dpr),2,Math.sqrt(12_000_000/(width*height)),8192/width,8192/height);
  return {width:Math.max(1,Math.floor(width*ratio)),height:Math.max(1,Math.floor(height*ratio)),ratio};
}
export function pageNumber(value,total){return Math.min(total,Math.max(1,Math.floor(Number(value)||1)));}
