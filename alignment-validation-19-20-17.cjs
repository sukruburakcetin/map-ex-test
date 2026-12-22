// Run from the widget root with Node and TypeScript. No network or ArcGIS required.
const fs=require('node:fs'),ts=require('typescript')
function load(file,names){
 const sf=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true)
 const functions=names.map(n=>sf.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name.text===n).getText(sf).replace(/^export /,''))
 return Function(ts.transpile(functions.join('\n'),{target:ts.ScriptTarget.ES2020})+'\nreturn {'+names.join(',')+'}')()
}
const {sourceCameraPath}=load('src/utils/pointCloudUtils.ts',['rodrigues','extractCameraPose','enuToWgs84','inspectCameraCenters','sourceCameraPath'])
const {inspectSourceOrientation,supportedPitch}=load('src/features/point-cloud/pointCloudGeometry.ts',['pointCloudCorridorBasis','inspectSourceOrientation','supportedPitch'])
const results=[]
function check(name,surface,grade,expected,options={}){
 const tan=d=>Math.tan(d*Math.PI/180)
 const pts=[],shots={},seq=[]
 for(let i=-20;i<=20;i++){
  const north=2.5*i
  for(let j=-5;j<=5;j++){
   const point={lon:j/111320,lat:north/111320,alt:north*tan(surface),sourceCluster:0}
   pts.push(point)
   if(options.other) pts.push({...point,alt:100-north,sourceCluster:1})
  }
  const east=options.curve?0.025*north*north:0
  seq.push({id:String(1000+i),lon:east/111320,lat:north/111320})
  shots[options.matched?String(1000+i):'pose_'+(i+20)]={rotation:[0,0,0],translation:[-east,-north,-1.6-north*tan(grade)]}
 }
 const report=inspectSourceOrientation(options.sparse?pts.slice(0,17):pts,0,0,0,0,()=>undefined)
 const rec={refLla:{latitude:0,longitude:0,altitude:0},_rawRec:{shots}}
 report.camera=sourceCameraPath([rec],seq,'1000',{lon:0,lat:0},0,{relation:'capture',imageId:'1000'},report.source?.[0])
 report.diagnostics={camera:report.camera.diagnostics}
 const fit=report.diagnostics.camera.centerFit
 const offered=supportedPitch(report)!==undefined
 results.push({name,offered,expected,fit:fit.status,matched:report.camera.matched})
}
check('Flat street',0,0,false)
check('Tilted reconstruction of a level highway',-27.3,-27.59,true)
check('Uphill street +5°',5,5,false)
check('Downhill street −5°',-5,-5,false)
check('Curved trajectory',-25,-25,false,{curve:true})
check('Real 12° mountain grade',12,12,false)
check('Real 12° grade with matching IDs',12,12,false,{matched:true})
check('Building plane beside level road',25,0,false)
check('Sparse reconstruction',-27,-27,false,{sparse:true})
check('Flat source with tilted neighbor',0,0,false,{other:true})
console.log(JSON.stringify(results,null,2))
for(const r of results)if(r.offered!==r.expected)console.error('Review:',r.name)
if(results.some(r=>r.offered!==r.expected))process.exitCode=1
