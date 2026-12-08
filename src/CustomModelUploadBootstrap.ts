import { Mesh, MeshStandardMaterial, Color } from 'three'
import { Mesh2MotionEngine } from './Mesh2MotionEngine'

export class CustomModelUploadBootstrap {
  private readonly mesh2motion_engine: Mesh2MotionEngine

  constructor () {
    this.mesh2motion_engine = new Mesh2MotionEngine()
    installSimpleStudio(this.mesh2motion_engine)
  }
}

// instantiate the class to setup event listeners
const app = new CustomModelUploadBootstrap()

function installSimpleStudio(engine: Mesh2MotionEngine): void {
  const welcome = document.getElementById('bw-welcome')
  document.getElementById('bw-start')?.addEventListener('click', () => {
    if (welcome) welcome.style.display = 'none'
    document.getElementById('model-upload')?.click()
  })
  document.getElementById('bw-open')?.addEventListener('click', () => {
    if (welcome) welcome.style.display = 'none'
  })
  const panel = document.createElement('section')
  panel.style.cssText = 'padding:12px;background:#202733;color:#fff;border-bottom:1px solid #596579;display:flex;flex-wrap:wrap;gap:8px;align-items:center'
  panel.innerHTML = '<strong>BORFAȘII • Mod simplu</strong><span id="bw-guide" role="status" style="flex:1;min-width:220px"></span><button id="bw-next" type="button">Continuă</button><button id="bw-retouch" type="button">Retuș materiale</button><button id="bw-advanced" type="button">Opțiuni avansate</button>'
  panel.id = 'bw-toolbar'
  document.querySelector('nav')?.after(panel)
  const css = document.createElement('style')
  css.textContent = '#bw-toolbar{position:relative;z-index:20;box-sizing:border-box;width:100%;gap:8px!important} #bw-guide{flex-basis:100%!important;min-width:0!important} #bw-toolbar button{white-space:normal;flex:0 1 auto} #tool-panel{top:var(--bw-panel-top,140px)!important;height:calc(100dvh - var(--bw-panel-top,140px))!important;max-width:min(340px,48vw);z-index:5} nav{overflow-x:auto;overflow-y:hidden} nav>div{flex-shrink:0} #bw-toolbar button:disabled{opacity:.55} @media(max-width:650px){#bw-toolbar{padding:6px!important}#bw-toolbar button{font-size:12px;padding:7px}#tool-panel{max-width:48vw}}'
  document.head.append(css)
  const resize = () => document.documentElement.style.setProperty('--bw-panel-top', Math.ceil(panel.getBoundingClientRect().bottom)+'px')
  new ResizeObserver(resize).observe(panel)
  window.addEventListener('resize',resize)
  resize()
  const labels: Record<string,string> = {'rotate-model-x-button':'X','reset-model-position-button':'Resetează poziția','auto-align-model-button':'Aliniază la sol','analyze-model-link':'Analizează modelul','action_back_to_load_model':'‹ Înapoi','action_back_to_load_skeleton':'‹ Înapoi','load-model-button':'Încarcă'}
  for(const [id,label] of Object.entries(labels)){const el=document.getElementById(id);if(el)el.textContent=label}
  const rotateLabel=document.querySelector('#load-skeleton-tools > span > span')
  if(rotateLabel)rotateLabel.textContent='Rotește personajul cu fața spre linia albastră'

  const editor = document.createElement('dialog')
  editor.style.cssText = 'max-width:min(360px,90vw);background:#202733;color:white;border:1px solid #778899;border-radius:12px;padding:20px;position:fixed;right:auto;left:12px;top:var(--bw-panel-top,140px);margin:0;z-index:9999;max-height:calc(100dvh - var(--bw-panel-top,140px) - 24px);overflow:auto;box-sizing:border-box'
  editor.innerHTML = '<h3>Retușare și personalizare</h3><p>Modifică modelul înainte de schelet.</p>'+[['height','Înălțime',80,120,100],['width','Lățime corp',80,120,100],['depth','Grosime corp',80,120,100],['rough','Material mat',0,100,70],['metal','Metalizare',0,100,0],['light','Luminozitate',60,140,100]].map(([id,label,min,max,value])=>'<label style="display:block;margin:10px 0">'+label+' <input style="width:100%" id="bw-'+id+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'"></label>').join('')+'<label>Culoare generală <input id="bw-tint" type="color" value="#ffffff"></label><p><button id="bw-auto">Retuș automat</button> <button id="bw-reset">Resetare</button></p><button id="bw-done">Aplică și închide</button>'
  document.body.append(editor)
  const navButton = document.createElement('button')
  navButton.textContent = 'Retușare / Personalizare'
  navButton.type = 'button'
  document.querySelector('nav > div')?.append(navButton)
  const originals = new Map<Mesh, {positions: Float32Array, materials: {mat:MeshStandardMaterial,color:Color,rough:number,metal:number}[]}>()
  let currentModel: object | null = null
  const get = (id:string) => editor.querySelector<HTMLInputElement>('#bw-'+id)!
  const apply = () => {
    if (String(engine.process_step) !== 'load-skeleton') return
    const model = engine.load_model_step.model_meshes()
    if (currentModel !== model) { originals.clear(); currentModel = model }
    model.traverse(obj => {
      if (!(obj as Mesh).isMesh) return
      const mesh = obj as Mesh
      if (!originals.has(mesh)) originals.set(mesh,{positions:new Float32Array(mesh.geometry.attributes.position.array),materials:(Array.isArray(mesh.material)?mesh.material:[mesh.material]).filter(m=>(m as MeshStandardMaterial).isMeshStandardMaterial).map(m=>{const mat=m as MeshStandardMaterial;return {mat,color:mat.color.clone(),rough:mat.roughness,metal:mat.metalness}})})
    })
    const tint = new Color(get('tint').value)
    for (const [mesh,base] of originals) {
      const p=mesh.geometry.attributes.position
      for(let i=0;i<p.count;i++) p.setXYZ(i,base.positions[i*3]*Number(get('width').value)/100,base.positions[i*3+1]*Number(get('height').value)/100,base.positions[i*3+2]*Number(get('depth').value)/100)
      p.needsUpdate=true; mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere()
      for(const m of base.materials){m.mat.color.copy(m.color).multiply(tint).multiplyScalar(Number(get('light').value)/100);m.mat.roughness=Number(get('rough').value)/100;m.mat.metalness=Number(get('metal').value)/100;m.mat.needsUpdate=true}
    }
  }
  editor.addEventListener('input',apply)
  const openEditor=()=>{if(String(engine.process_step)!=='load-skeleton'){guide.textContent='Importă mai întâi un model sau revino la etapa de poziționare.';return} if(!editor.open)editor.show()}
  navButton.onclick=openEditor
  editor.querySelector<HTMLButtonElement>('#bw-done')!.onclick=()=>{apply();editor.close()}
  editor.querySelector<HTMLButtonElement>('#bw-auto')!.onclick=()=>{get('rough').value='82';get('metal').value='0';get('light').value='110';apply()}
  editor.querySelector<HTMLButtonElement>('#bw-reset')!.onclick=()=>{for(const id of ['height','width','depth','light'])get(id).value='100';get('tint').value='#ffffff';apply();for(const base of originals.values())for(const m of base.materials){m.mat.color.copy(m.color);m.mat.roughness=m.rough;m.mat.metalness=m.metal;m.mat.needsUpdate=true}}

  const guide = panel.querySelector<HTMLElement>('#bw-guide')!
  const next = panel.querySelector<HTMLButtonElement>('#bw-next')!
  const retouch = panel.querySelector<HTMLButtonElement>('#bw-retouch')!
  let advanced = false
  const advancedIds = ['load-model-debug-checkbox','weight-paint-toggle','enable-weight-paint-step','preview-plane-checkbox']
  const updateAdvanced = () => {
    for (const id of advancedIds) {
      const el = document.getElementById(id)
      if (el) el.style.visibility = advanced ? '' : 'hidden'
    }
  }
  panel.querySelector<HTMLButtonElement>('#bw-advanced')!.onclick = () => { advanced = !advanced; updateAdvanced() }
  const click = (id: string) => {
    const el = document.getElementById(id) as HTMLButtonElement | null
    if (el && !el.disabled) el.click()
  }
  const messages: Record<string, [string,string,string]> = {
    'load-model':['1/5 • Încarcă personajul GLB.','Alege fișierul','model-upload'],
    'load-skeleton':['2/5 • Aliniază modelul și alege Human pentru un personaj biped.','Pregătește scheletul','load-skeleton-button'],
    'edit-skeleton':['3/5 • Verifică dacă oasele sunt în interiorul corpului.','Atașează scheletul','action_bind_pose'],
    'weight-painting':['3/5 • Verifică deformarea înainte de a continua.','Continuă la animații','action_continue_to_animations'],
    'animations-export':['4–5/5 • Alege animațiile și folosește exportul GLB din panoul original.','Caută mers',''],
  }
  next.onclick = () => {
    const step = String(engine.process_step)
    if (step === 'load-skeleton') {
      click('auto-align-model-button')
      const select = document.getElementById('skeleton-selection') as HTMLSelectElement | null
      const human = select && Array.from(select.options).find(o => /human/i.test(o.value+' '+o.text))
      if (select && human && select.value !== human.value) { select.value = human.value; select.dispatchEvent(new Event('change',{bubbles:true})) }
      guide.textContent = 'Schelet biped selectat. Verifică poziția și apasă Editează scheletul.'
      if(select && human && select.value===human.value && !((document.getElementById('load-skeleton-button') as HTMLButtonElement|null)?.disabled)) click('load-skeleton-button')
      return
    }
    if (step === 'animations-export') {
      const filter = document.getElementById('animation-filter') as HTMLInputElement | null
      if (filter) { filter.value = 'walk'; filter.dispatchEvent(new Event('input',{bubbles:true})); filter.focus() }
      return
    }
    const action = messages[step]?.[2]
    if (action) click(action)
  }
  retouch.onclick = openEditor
  let previous = ''
  engine.add_frame_listener(() => {
    const step = String(engine.process_step)
    if (step === previous) return
    previous = step
    if (step !== 'load-skeleton' && editor.open) editor.close()
    const info = messages[step]
    guide.textContent = info?.[0] ?? 'Se procesează personajul…'
    next.textContent = info?.[1] ?? 'Așteaptă'
    next.disabled = !info
    retouch.disabled = step !== 'load-skeleton'
    navButton.disabled = step !== 'load-skeleton'
    const title=document.getElementById('current-step-label')
    const titles:Record<string,string>={'load-model':'Importă personaj','load-skeleton':'Pregătire schelet','edit-skeleton':'Potrivește articulațiile','weight-painting':'Verifică deformarea','animations-export':'Animații și export'}
    if(title && titles[step])title.textContent=titles[step]
    if(step==='load-skeleton'){const select=document.getElementById('skeleton-selection') as HTMLSelectElement|null;if(select){for(const option of Array.from(select.options)){if(!option.value)option.text='Alege scheletul';else if(/human/i.test(option.value))option.text='Human – personaj biped'}}}
    updateAdvanced()
  })
}
