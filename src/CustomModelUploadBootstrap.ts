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
  document.querySelector('nav')?.after(panel)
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
      guide.textContent = 'Verifică scheletul Human și apasă Editează scheletul când este pregătit.'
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
  retouch.onclick = () => {
    if (String(engine.process_step) !== 'load-skeleton') return
    for (const material of engine.load_model_step.models_material_list()) {
      if ('roughness' in material && typeof material.roughness === 'number') material.roughness = Math.max(.45,material.roughness)
      material.needsUpdate = true
    }
    guide.textContent = 'Retuș aplicat: materiale mai mate. Texturile originale sunt păstrate.'
  }
  let previous = ''
  engine.add_frame_listener(() => {
    const step = String(engine.process_step)
    if (step === previous) return
    previous = step
    const info = messages[step]
    guide.textContent = info?.[0] ?? 'Se procesează personajul…'
    next.textContent = info?.[1] ?? 'Așteaptă'
    next.disabled = !info
    retouch.disabled = step !== 'load-skeleton'
    updateAdvanced()
  })
}
