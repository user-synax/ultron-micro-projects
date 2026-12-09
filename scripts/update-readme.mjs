import { readFileSync, writeFileSync } from "node:fs";

function render(readme,config){
  const projects=new Map();
  for(const [key,value] of Object.entries(config)){
    const id=key.match(/^UL-\d{2}(?= )/)?.[0];
    if(!id||projects.has(id)||!(value==="deferred"||(Number.isInteger(value)&&value>=0&&value<=100)))throw Error("Invalid project progress: "+key);
    projects.set(id,value);
  }
  if(projects.size!==52)throw Error("Expected exactly 52 projects");
  for(let i=1;i<=52;i++)if(!projects.has("UL-"+String(i).padStart(2,"0")))throw Error("Missing project "+i);
  const values=[...projects.values()];
  const done=values.filter(v=>v===100).length, building=values.filter(v=>typeof v==="number"&&v>0&&v<100).length, deferred=values.filter(v=>v==="deferred").length;
  const pct=Math.round(done/52*100), filled=Math.round(done/52*20);
  function block(name,body){
    const start="<!-- ultron:"+name+":start -->", end="<!-- ultron:"+name+":end -->";
    const a=readme.indexOf(start), b=readme.indexOf(end);
    if(a<0||b<a||readme.indexOf(start,a+1)!==-1||readme.indexOf(end,b+1)!==-1)throw Error("Missing or duplicate markers: "+name);
    readme=readme.slice(0,a+start.length)+"\n"+body+"\n"+readme.slice(b);
  }
  block("badge",`[![Progress](https://img.shields.io/badge/SHIPPED-${done}%2F52-${done===52?"16a34a":"64748b"}?style=for-the-badge)](#mission-control)`);
  block("summary",`| Projects shipped | In progress | Deferred | Target practice |\n| :---: | :---: | :---: | :---: |\n| **${done} / 52** | **${building}** | **${deferred}** | **676h** |\n\n\`${"█".repeat(filled)}${"░".repeat(20-filled)}\` **${pct}% shipped** · 5 disciplines · 13h/week`);
  const seen=new Set();
  readme=readme.replace(/^(\| (UL-\d{2}) \|.*?\|) [^|\n]* \|$/gm,(_,prefix,id)=>{
    if(!projects.has(id)||seen.has(id))throw Error("Unknown or duplicate README row: "+id);
    seen.add(id);
    const v=projects.get(id), status=v==="deferred"?"⏸ Deferred":v===100?"🟩 Shipped · 100%":v===0?"⬜ Planned · 0%":`🟨 Building · ${v}%`;
    return `${prefix} ${status} |`;
  });
  if(seen.size!==projects.size)throw Error("README and config project IDs differ");
  return readme;
}

const readmePath = new URL("../README.md", import.meta.url);
const configPath = new URL("../ultron.config.json", import.meta.url);
const before = readFileSync(readmePath, "utf8");
const after = render(before, JSON.parse(readFileSync(configPath, "utf8")));
if (before !== after) writeFileSync(readmePath, after);
console.log(before === after ? "README already up to date." : "README progress updated.");
