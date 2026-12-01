import React, {useEffect, useMemo, useRef, useState} from "react";
import {createRoot} from "react-dom/client";
import Plotly from "plotly.js-basic-dist-min";
import "./style.css";

const teal = "#117f76";
const fields = ["Platform", "Genre", "Publisher"];
const integer = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", {notation: "compact", maximumFractionDigits: 2});
const copies = millions => compact.format(millions * 1e6);
const sum = (rows, key) => rows.reduce((n, row) => n + row[key], 0);
function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a,b) => a-b);
  return (sorted[Math.floor((sorted.length-1)/2)] + sorted[Math.floor(sorted.length/2)]) / 2;
}
function group(rows, key) {
  const result = new Map();
  for (const row of rows) {
    if (row[key] == null) continue;
    const item = result.get(row[key]) ?? {label: row[key], sales: 0, count: 0};
    item.sales += row.Global_Sales;
    item.count++;
    result.set(row[key], item);
  }
  return [...result.values()];
}
function Chart({data, layout, label}) {
  const ref = useRef();
  useEffect(() => {
    const node = ref.current;
    Plotly.react(node, data, {
      autosize:true, margin:{l:48,r:18,t:12,b:42}, height:260,
      font:{family:"system-ui",size:11,color:"#466168"}, showlegend:false,
      paper_bgcolor:"transparent", plot_bgcolor:"transparent", ...layout,
    }, {displayModeBar:false, responsive:true});
    const observer = new ResizeObserver(() => Plotly.Plots.resize(node));
    observer.observe(node.parentElement);
    return () => { observer.disconnect(); Plotly.purge(node); };
  }, [data, layout]);
  return <div className="chart" ref={ref} role="img" aria-label={label}/>;
}
function Select({label, value, options, change, all}) {
  return <label>{label}<select value={value} onChange={e => change(e.target.value)}>
    {all && <option value="">{all}</option>}
    {options.map(v => <option key={v}>{v}</option>)}
  </select></label>;
}
function Card({label, children, note}) {
  return <div className="kpi"><small>{label}</small><strong>{children}</strong><span>{note}</span></div>;
}
function Panel({title, subtitle, action, children}) {
  return <section className="panel"><header><div><h2>{title}</h2><p>{subtitle}</p></div>{action}</header>{children}</section>;
}
function Toggle({choices, value, change}) {
  return <div className="toggle">{choices.map(c => <button key={c} aria-pressed={value===c} onClick={()=>change(c)}>{c}</button>)}</div>;
}
function SalesTable({rows}) {
  const [sort,setSort] = useState({key:"Global_Sales",dir:-1});
  const [page,setPage] = useState(0);
  const sorted = useMemo(() => [...rows].sort((a,b) => {
    const x=a[sort.key], y=b[sort.key];
    if(x==null || y==null) return Number(x==null)-Number(y==null);
    return sort.dir*(typeof x==="string"?x.localeCompare(y):x-y);
  }),[rows,sort]);
  const last = Math.max(0,Math.ceil(rows.length/10)-1);
  const current = Math.min(page,last);
  return <Panel title="Release ledger" subtitle="Individual game-platform releases, ranked by global sales by default.">
    <div className="scroll"><table><thead><tr>{["Name","Platform","Year","Genre","Publisher","Global_Sales"].map(k =>
      <th key={k} aria-sort={sort.key===k?(sort.dir===1?"ascending":"descending"):"none"}><button onClick={()=>{
        setSort({key:k,dir:k===sort.key?-sort.dir:k==="Global_Sales"?-1:1});setPage(0);
      }}>{k==="Global_Sales"?"Copies sold":k} {k===sort.key?(sort.dir===1?"↑":"↓"):"↕"}</button></th>
    )}</tr></thead><tbody>{sorted.slice(current*10,current*10+10).map(row=><tr key={row.id}>
      <td>{row.Name}</td><td>{row.Platform}</td><td>{row.Year??"—"}</td><td>{row.Genre}</td><td>{row.Publisher}</td><td>{copies(row.Global_Sales)}</td>
    </tr>)}</tbody></table></div><footer><span>Page {current+1} of {last+1}</span><button disabled={!current} onClick={()=>setPage(current-1)}>Previous</button><button disabled={current===last} onClick={()=>setPage(current+1)}>Next</button></footer>
  </Panel>;
}
function Overview({rows, options}) {
  const [f,setF]=useState({});
  const [rank,setRank]=useState("Platform");
  const [unit,setUnit]=useState("Share");
  const update=(k,v)=>setF({...f,[k]:v});
  const filtered=useMemo(()=>rows.filter(r=>fields.every(k=>!f[k]||r[k]===f[k]) &&
    (!f.from || (r.Year!=null && r.Year>=Number(f.from))) && (!f.to || (r.Year!=null && r.Year<=Number(f.to)))),[rows,f]);
  const trend=group(filtered,"Year").sort((a,b)=>a.label-b.label);
  const ranked=group(filtered,rank).sort((a,b)=>b.sales-a.sales).slice(0,10).reverse();
  const regions=["North America","Europe","Japan","Other"];
  const values=["NA_Sales","EU_Sales","JP_Sales","Other_Sales"].map(k=>sum(filtered,k));
  const colors=[teal,"#6dab9e","#eaa858","#7677a9"];
  const regionalTotal=values.reduce((a,b)=>a+b,0);
  return <>
    <div className="filters">{fields.map(k=><Select key={k} label={k} value={f[k]??""} options={options[k]} all={`All ${k==="Genre"?"genres":k.toLowerCase()+"s"}`} change={v=>update(k,v)}/>)}
      <Select label="From year" value={f.from??""} options={options.Year.filter(y=>!f.to||y<=+f.to)} all="Earliest" change={v=>update("from",v)}/>
      <Select label="To year" value={f.to??""} options={options.Year.filter(y=>!f.from||y>=+f.from)} all="Latest" change={v=>update("to",v)}/>
      <button onClick={()=>setF({})}>Reset filters</button></div>
    <div className="cards"><Card label="Global sales" note="Copies across selected releases">{copies(sum(filtered,"Global_Sales"))}</Card>
      <Card label="Releases" note="Distinct dataset entries">{integer.format(filtered.length)}</Card>
      <Card label="Median sales" note="Copies per selected release">{filtered.length?copies(median(filtered.map(r=>r.Global_Sales))):"—"}</Card></div>
    {!filtered.length?<div className="empty">No releases match these filters.</div>:<>
    <div className="grid"><Panel title="Sales by release year" subtitle="Lifetime copies sold, grouped by the year games launched.">
      {trend.length?<Chart label="Global sales by release year" data={[{type:"scatter",mode:"lines+markers",x:trend.map(i=>i.label),y:trend.map(i=>i.sales),customdata:trend.map(i=>i.count),line:{color:teal,width:3},marker:{size:5},fill:"tozeroy",fillcolor:"#117f7618",hovertemplate:"%{x} · %{y:.2f}M copies<br>%{customdata} releases<extra></extra>"}]} layout={{yaxis:{ticksuffix:"M",gridcolor:"#e5eeeb",rangemode:"tozero"}}}/>:<p>No dated releases in this selection.</p>}
    </Panel><Panel title="Regional mix" subtitle="Distribution of recorded regional sales." action={<Toggle choices={["Share","Copies"]} value={unit} change={setUnit}/>}>
      {regionalTotal>0?<Chart label="Regional sales donut chart" data={[{type:"pie",labels:regions,values,hole:.69,sort:false,marker:{colors},textinfo:"none",hovertemplate:"%{label}: %{percent} · %{value:.2f}M<extra></extra>"}]} layout={{height:182,margin:{l:2,r:2,t:5,b:5},annotations:[{text:copies(regionalTotal),showarrow:false,font:{size:23,color:"#183940"}}]}}/>:<p>No recorded regional sales.</p>}
      <div className="legend">{regions.map((r,i)=><span key={r}><i style={{background:colors[i]}}/>{r} <b>{unit==="Share"?`${(regionalTotal?100*values[i]/regionalTotal:0).toFixed(1)}%`:copies(values[i])}</b></span>)}</div>
    </Panel></div>
    <Panel title={`Leading ${rank.toLowerCase()}s`} subtitle="Top ten by total global copies sold." action={<Toggle choices={["Platform","Genre"]} value={rank} change={setRank}/>}>
      <Chart label={`${rank} sales rankings`} data={[{type:"bar",orientation:"h",x:ranked.map(i=>i.sales),y:ranked.map(i=>i.label),marker:{color:teal},hovertemplate:"%{y}: %{x:.2f}M copies<extra></extra>"}]} layout={{height:290,margin:{l:90,r:25,t:8,b:36},xaxis:{ticksuffix:"M",gridcolor:"#e5eeeb"},yaxis:{type:"category"}}}/>
    </Panel><SalesTable rows={filtered}/></>}
  </>;
}
function Prediction({rows,options}) {
  const [profile,setProfile]=useState({Platform:"Wii",Genre:"Sports",Publisher:"Nintendo",Year:2010});
  const [result,setResult]=useState(null), [busy,setBusy]=useState(false), [error,setError]=useState("");
  const update=(k,v)=>{setProfile({...profile,[k]:v});setResult(null);setError("");};
  async function submit(e) {
    e.preventDefault(); setBusy(true);setError("");setResult(null);
    try {
      const response=await fetch("/api/predict",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(profile)});
      if(!response.ok) throw Error(response.status===503?"The trained model is unavailable.":"Prediction failed. Check the profile and try again.");
      setResult(await response.json());
    } catch(e) {setError(e.message);} finally {setBusy(false);}
  }
  const similar=rows.filter(r=>r.Platform===profile.Platform && r.Genre===profile.Genre && r.Year!=null && r.Year<profile.Year).map(r=>r.Global_Sales);
  const scores=result?.scores;
  // Bin explicitly so every historical release is represented, including outliers.
  let distribution=null;
  if(result && similar.length) {
    const step=Math.max(.01,Math.max(...similar,result.sales)/24);
    const bins=Array(24).fill(0);
    similar.forEach(v=>bins[Math.min(23,Math.floor(v/step))]++);
    distribution=<Chart label="Comparable releases by sales with prediction marker" data={[{type:"bar",x:bins.map((_,i)=>(i+.5)*step),y:bins,width:step*.94,marker:{color:"#76b9a9"},hovertemplate:"Bin midpoint: %{x:.2f}M<br>%{y} releases<extra></extra>"}]} layout={{xaxis:{title:{text:"Global copies sold (millions)"}},yaxis:{title:{text:"Releases"}},shapes:[{type:"line",x0:result.sales,x1:result.sales,yref:"paper",y0:0,y1:1,line:{color:"#b66a22",width:3,dash:"dot"}}]}}/>;
  }
  return <><div className="grid predict"><Panel title="Game profile" subtitle="Choose the details known before release.">
    <form onSubmit={submit}><fieldset disabled={busy}>{fields.map(k=><Select key={k} label={k} value={profile[k]} options={options[k]} change={v=>update(k,v)}/>)}
    <label>Release year<input type="number" required min="1980" max="2100" value={profile.Year} onChange={e=>update("Year",e.target.value)}/></label>
    <button className="primary">{busy?"Estimating…":"Predict sales →"}</button></fieldset></form></Panel>
    <Panel title="Sales estimate" subtitle="Estimated lifetime global copies for one platform release.">
      {error && <p role="alert">{error}</p>}
      {result?<div aria-live="polite"><div className="estimate">{copies(result.sales)}</div><small>Estimated copies sold</small>
        <hr/><p>{similar.length?`Median of ${integer.format(similar.length)} earlier ${profile.Genre} releases on ${profile.Platform}: ${copies(median(similar))} copies.`:"No earlier releases match this platform and genre."}</p>
        {profile.Year>options.Year.at(-1) && <p>This release year is outside the historical dataset.</p>}
      </div>:<div className="empty">Submit a game profile to see its estimate.</div>}
    </Panel></div>{result && <><Panel title="Historical comparison" subtitle="Earlier releases on the same platform and in the same genre. The dotted line marks your estimate.">{distribution??<p>No comparable releases to plot.</p>}</Panel>
    <Panel title="Model accuracy" subtitle={`Average absolute error on ${integer.format(scores.count)} held-out releases from ${scores.from}–${scores.to}. Lower is better.`}>
    <div className="cards"><Card label="Random forest" note="Average error in copies">{copies(scores.mae)}</Card><Card label="Training median baseline" note="Average error in copies">{copies(scores.baseline)}</Card></div></Panel></>}</>;
}
function App() {
  const [rows,setRows]=useState(null),[error,setError]=useState(""),[tab,setTab]=useState("Sales overview");
  useEffect(()=>{fetch("/api/releases").then(r=>{if(!r.ok)throw Error();return r.json();}).then(({columns,data})=>
    setRows(data.map((values,id)=>({...Object.fromEntries(columns.map((k,i)=>[k,values[i]])),id})))).catch(()=>setError("Could not load the sales dataset. Reload to try again."));},[]);
  const options=useMemo(()=>Object.fromEntries([...fields,"Year"].map(k=>[k,[...new Set((rows??[]).map(r=>r[k]).filter(v=>v!=null))].sort(k==="Year"?(a,b)=>a-b:undefined)])),[rows]);
  return <><nav><div className="brand"><b>▥</b> Sales Atlas</div><span>Video game analytics</span></nav>
    <main><div className="eyebrow">RESEARCH DASHBOARD</div><h1>{tab==="Sales overview"?"Video game sales":"Predict game sales"}</h1>
    <p className="intro">{tab==="Sales overview"?"Explore global performance across platforms, genres, and regions.":"Estimate a release’s global sales and compare it with the historical record."}</p>
    <div className="tabs"><Toggle choices={["Sales overview","Predict sales"]} value={tab} change={setTab}/></div>
    {error?<p role="alert">{error}</p>:!rows?<p>Loading sales data…</p>:tab==="Sales overview"?<Overview rows={rows} options={options}/>:<Prediction rows={rows} options={options}/>}
    <aside>Source: Video Game Sales dataset · Sales figures represent copies, not revenue.</aside></main></>;
}
createRoot(document.getElementById("root")).render(<App/>);
