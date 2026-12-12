// 自动修改器（Auto Trainer）1.0.4
// 修正：引擎模块必须从 ctx.unsafe.engine 取（NextWaveButton 同款），并做多路径兜底
const VERSION = '1.0.4'

async function loadModule(ctx, path) {
  const engine = ctx && ctx.unsafe && ctx.unsafe.engine
  if (engine && typeof engine.getSystemModule === 'function') {
    try {
      let r = engine.getSystemModule(path)
      if (r && typeof r.then === 'function') r = await r
      if (r) return r
    } catch (_) {}
  }
  const engine2 = ctx && ctx.engine
  if (engine2 && typeof engine2.getSystemModule === 'function') {
    try {
      let r = engine2.getSystemModule(path)
      if (r && typeof r.then === 'function') r = await r
      if (r) return r
    } catch (_) {}
  }
  try {
    const sys = globalThis.System
    if (sys && typeof sys.import === 'function') return await sys.import(path)
  } catch (_) {}
  try {
    const cc = globalThis.cc
    if (cc && cc.assetManager) {
      const bundle = cc.assetManager.getBundle('')
      if (bundle && typeof bundle.load === 'function') {
        return await new Promise((resolve) => {
          bundle.load(path, (err, asset) => resolve(err ? null : asset))
        })
      }
    }
  } catch (_) {}
  return null
}

// 在模块命名空间里找出「原型上带某个方法」的类
function findClass(mod, prop, hint) {
  if (!mod) return null
  try {
    if (hint && mod[hint] && typeof mod[hint] === 'function') return mod[hint]
  } catch (_) {}
  try {
    for (const k of Object.keys(mod)) {
      const v = mod[k]
      if (typeof v === 'function' && v.prototype && typeof v.prototype[prop] === 'function') return v
    }
  } catch (_) {}
  return null
}

function findStaticOwner(mod, prop) {
  if (!mod) return null
  try {
    for (const k of Object.keys(mod)) {
      const v = mod[k]
      if (typeof v === 'function' && typeof v[prop] === 'function') return v
    }
  } catch (_) {}
  return null
}

export default {
  async setup(ctx) {
    const applied = []
    let restored = false
    let timer = null
    const journal = { at: new Date().toISOString(), version: VERSION, steps: [] }
    let store = null
    const save = () => {
      try {
        if (store && typeof store.update === 'function') store.update(() => journal)
      } catch (_) {}
    }

    try {
      store = ctx.storage.open({
        scope: 'global',
        version: 1,
        defaults: { journal: null },
      })
    } catch (_) { store = null }
    save()

    const restoreAll = () => {
      if (restored) return
      restored = true
      if (timer) { try { clearInterval(timer) } catch (_) {} timer = null }
      for (const p of applied) {
        try { p.obj[p.key] = p.original } catch (_) {}
      }
      applied.length = 0
    }

    const patchMethod = (obj, key, make, label) => {
      try {
        if (!obj) { journal.steps.push(label + ': no-object'); return false }
        const original = obj[key]
        if (typeof original !== 'function') { journal.steps.push(label + ': no-method'); return false }
        if (original.__autoTrainer) { journal.steps.push(label + ': already'); return true }
        const wrapped = make(original)
        wrapped.__autoTrainer = true
        obj[key] = wrapped
        applied.push({ obj, key, original })
        journal.steps.push(label + ': ok')
        return true
      } catch (e) {
        journal.steps.push(label + ': err ' + (e && e.message))
        return false
      }
    }

    const install = async () => {
      if (restored) return false
      const dmod = await loadModule(ctx, 'chunks:///_virtual/dropping.ts')
      const cmod = await loadModule(ctx, 'chunks:///_virtual/CardUIUpper.ts')
      const lmod = await loadModule(ctx, 'chunks:///_virtual/levelController.ts')

      journal.keys = {
        dropping: dmod ? Object.keys(dmod) : null,
        card: cmod ? Object.keys(cmod) : null,
        level: lmod ? Object.keys(lmod) : null,
      }

      const Dropping = findClass(dmod, 'characterUpdate', 'dropping')
      const CardUI = findClass(cmod, 'coolDown', 'CardUIUpper')
      const LevelPlay = findStaticOwner(lmod, 'addEvolvedPlant') || (lmod && lmod.LevelPlay) || null

      if (!Dropping || !CardUI || !LevelPlay) {
        journal.steps.push('missing: ' + [!Dropping && 'Dropping', !CardUI && 'CardUI', !LevelPlay && 'LevelPlay'].filter(Boolean).join(','))
        save()
        return false
      }

      let okCount = 0
      if (patchMethod(Dropping.prototype, 'characterUpdate', (original) => function () {
        const result = original.apply(this, arguments)
        try {
          if (this.ui && typeof this.collectable === 'function' && this.collectable() &&
            (typeof this.collectable_after !== 'function' || this.collectable_after())) this.collect()
        } catch (_) {}
        return result
      }, 'autoCollect')) okCount++

      if (patchMethod(CardUI.prototype, 'coolDown', (original) => function (dt) {
        try { this.CD = 0 } catch (_) {}
        return original.call(this, 0)
      }, 'noCooldown')) okCount++

      if (patchMethod(LevelPlay, 'addEvolvedPlant', (original) => function (evolved) {
        try { if (evolved) evolved.MaxCount = 0 } catch (_) {}
        return original.apply(this, arguments)
      }, 'noFusionLimit')) okCount++

      save()
      if (timer) { try { clearInterval(timer) } catch (_) {} timer = null }
      try { ctx.log.info('[修改器] ' + okCount + '/3 补丁已安装 (' + VERSION + ')') } catch (_) {}
      return okCount > 0
    }

    await install()

    if (applied.length < 3 && !restored) {
      let tries = 0
      timer = setInterval(async () => {
        tries += 1
        if (applied.length >= 3 || restored || tries > 240) { try { clearInterval(timer) } catch (_) {} timer = null; return }
        await install()
      }, 1000)
    }

    const register = (cb) => {
      try {
        if (ctx.runtime && typeof ctx.runtime.onDispose === 'function') {
          ctx.runtime.onDispose(cb, 'auto-trainer')
          return true
        }
      } catch (_) {}
      try {
        if (ctx.events && typeof ctx.events.onDispose === 'function') {
          ctx.events.onDispose(cb)
          return true
        }
      } catch (_) {}
      return false
    }
    register(restoreAll)

    return { dispose: restoreAll, version: VERSION }
  },
}
