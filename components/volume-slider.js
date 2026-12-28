// Dot · 01 / v2. Use the same template and registration for preview and export.
const volumeSlider = (() => {
const markup = `<template id="mk-volume-template">
<style>
:host{display:block;min-width:0;box-sizing:border-box;color:var(--mk-fg,#f5f5f7);--mk-accent:#94a4ff;--mk-track:#414248;--mk-fg:#f5f5f7;--mk-focus:#94a4ff;--mk-edge:#78ceff;--mk-thumb:#f8f9ff;--mk-shadow:rgba(0,0,0,.44);font-family:inherit;direction:ltr;-webkit-tap-highlight-color:transparent}
:host([theme=light]){--mk-accent:#505fe6;--mk-track:#c7c9d0;--mk-fg:#17181c;--mk-focus:#505fe6;--mk-edge:#246de3;--mk-thumb:#505fe6;--mk-shadow:rgba(36,49,110,.24)}
*,*::before,*::after{box-sizing:border-box}
.row{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:43px}
.label{display:flex;align-items:center;gap:10px;font-weight:550;font-size:17px;line-height:1.4;min-width:0}
.label span{min-width:0;overflow-wrap:anywhere}
.speaker{width:25px;height:25px;flex:none;overflow:visible}
.readout{flex:none;font-size:35px;font-weight:500;line-height:1;letter-spacing:-1.3px;font-variant-numeric:tabular-nums;display:flex;align-items:baseline;justify-content:flex-end;gap:2px;min-width:100px}
.readout small{font-size:17px;letter-spacing:0;font-weight:500}
.track{position:relative;height:54px;margin-top:13px;touch-action:pan-y;cursor:ew-resize;isolation:isolate;border-radius:12px;user-select:none;overflow-x:clip;overflow-y:visible}
.rail{position:absolute;inset:0 7px;pointer-events:none}
.tick{position:absolute;top:50%;width:2.7px;height:var(--h);border-radius:3px;background:var(--mk-track);transform:translate(-50%,-50%) scaleY(calc(1 + .37 * var(--strength,0)));transition:transform 180ms cubic-bezier(.22,.8,.3,1);pointer-events:none}
.tick.selected{background:var(--mk-accent)}
.tick::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--mk-edge);opacity:calc(var(--strength,0) * .73);transition:opacity 180ms ease}
:host([theme=light]) .tick::after{background:#505fe6;opacity:calc(var(--strength,0)*.62)}
.thumb{position:absolute;top:50%;width:8px;height:31px;border-radius:8px;transform:translate(-50%,-50%);background:var(--mk-thumb);box-shadow:0 2px 5px var(--mk-shadow);border:1px solid #ffffffb8;z-index:2;pointer-events:none}
:host([theme=light]) .thumb{background:linear-gradient(160deg,#ffffff 0%,#a9b1ff 15%,#505fe6 45%,#3945d1 100%);border:1px solid #3d4bd3;box-shadow:0 2px 4px var(--mk-shadow),inset 0 1px 1px #ffffffad}
.halo{position:absolute;top:50%;width:52px;height:48px;transform:translate(-50%,-50%);background:radial-gradient(ellipse,#78ceff43 0%,#94a4ff20 36%,transparent 72%);opacity:0;transition:opacity 200ms ease;pointer-events:none}
:host([theme=light]) .halo{background:radial-gradient(ellipse,#505fe61b,transparent 72%)}
.track[data-active] .halo{opacity:1;transition-duration:70ms}
.track[data-active] .tick,.track[data-active] .tick::after{transition-duration:45ms}
.track[data-active] .thumb{box-shadow:0 0 8px #78ceff90,0 0 18px #78ceff42}
:host([theme=light]) .track[data-active] .thumb{box-shadow:0 3px 6px #263b8650,inset 0 1px 2px #fff}
input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit;touch-action:pan-y;z-index:4;pointer-events:none}
.track:not([data-pointer-focus]):has(input:focus-visible){outline:2px solid var(--mk-focus);outline-offset:4px}
:host([disabled]){opacity:.5}
:host([disabled]) .track{cursor:not-allowed}
@media(prefers-reduced-motion:reduce){.tick,.tick::after,.halo{transition:none!important}.tick{transform:translate(-50%,-50%)}.tick::after,.halo{opacity:0!important}.track[data-active] .thumb{box-shadow:0 2px 5px var(--mk-shadow)}}
@media(forced-colors:active){.tick{background:GrayText;forced-color-adjust:none}.tick.selected{background:Highlight}.thumb{background:Highlight!important;border:1px solid CanvasText;forced-color-adjust:none}.track:not([data-pointer-focus]):has(input:focus-visible){outline-color:Highlight}}
</style>
<div class="row">
<label class="label" for="level"><svg class="speaker" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="wave1" d="M15 9a4.1 4.1 0 0 1 0 6"/><path class="wave2" d="M17.5 6a8.1 8.1 0 0 1 0 12"/><path class="mute" d="m15.8 10 4 4m0-4-4 4" hidden/></svg><span>音量</span></label>
<div class="readout" aria-hidden="true"><span class="number">68</span><small>%</small></div>
</div>
<div class="track"><div class="rail" aria-hidden="true"><div class="halo"></div><div class="thumb"></div></div><input id="level" type="range" min="0" max="100" step="1" value="68" aria-valuetext="68%"></div>
</template>`;

function registerVolumeSlider() {
  if(customElements.get('mk-volume-slider')) return;
  const template = document.getElementById('mk-volume-template');
  const normalize = v => Math.min(100, Math.max(0, Math.round(Number.isFinite(Number(v)) ? Number(v) : 68)));
  class VolumeSlider extends HTMLElement {
    static observedAttributes = ['value','label','disabled'];
    constructor(){
      super();
      this.attachShadow({mode:'open'}).append(template.content.cloneNode(true));
      const root=this.shadowRoot;
      this.input=root.querySelector('input');
      this.track=root.querySelector('.track');
      this.rail=root.querySelector('.rail');
      this.number=root.querySelector('.number');
      this.thumb=root.querySelector('.thumb');
      this.halo=root.querySelector('.halo');
      this.ticks=[];
      for(let i=0;i<=50;i++){
        const tick=document.createElement('span');
        tick.className='tick';
        tick.style.left=(i*2)+'%';
        tick.style.setProperty('--h', (i%5===0?24:i%5===2?19:16)+'px');
        this.rail.prepend(tick);
        this.ticks.push(tick);
      }
      this._value=68; this.pointer=null; this.offset=0; this.grabX=0; this.pendingGrab=false;
      this.input.addEventListener('input',()=>this.update(this.input.valueAsNumber,true));
      this.track.addEventListener('pointerdown',e=>this.begin(e));
      this.track.addEventListener('pointermove',e=>this.move(e));
      this.track.addEventListener('pointerup',e=>this.end(e));
      this.track.addEventListener('pointercancel',e=>{if(e.pointerId===this.pointer)this.finish();});
      this.track.addEventListener('lostpointercapture',e=>{if(e.pointerId===this.pointer)this.finish();});
      this.input.addEventListener('blur',()=>{this.finish();this.track.removeAttribute('data-pointer-focus');});
      this.input.addEventListener('keydown',e=>{this.track.removeAttribute('data-pointer-focus');if(e.key==='Escape')this.finish();});
      this.onWindowBlur=()=>this.finish();
      this.onVisibility=()=>{if(document.hidden)this.finish();};
      this.paint();
    }
    connectedCallback(){
      window.addEventListener('blur',this.onWindowBlur);
      document.addEventListener('visibilitychange',this.onVisibility);
    }
    disconnectedCallback(){
      this.finish();
      window.removeEventListener('blur',this.onWindowBlur);
      document.removeEventListener('visibilitychange',this.onVisibility);
    }
    attributeChangedCallback(name,old,v){
      if(name==='value')this.value=v===null?68:v;
      if(name==='label')this.shadowRoot.querySelector('.label span').textContent=v||'音量';
      if(name==='disabled'){this.input.disabled=this.hasAttribute('disabled');if(this.input.disabled)this.finish();}
    }
    get value(){return this._value;}
    set value(v){this.finish();this.update(v,false);}
    begin(e){
      if(this.input.disabled||!e.isPrimary||e.button!==0||this.pointer!==null)return;
      e.preventDefault();
      this.track.setAttribute('data-pointer-focus','');
      this.input.focus({preventScroll:true});
      const rect=this.rail.getBoundingClientRect();
      const center=rect.left+rect.width*this._value/100;
      this.grabX=e.clientX;
      this.pendingGrab=Math.abs(e.clientX-center)<=6;
      this.offset=this.pendingGrab?e.clientX-center:0;
      this.pointer=e.pointerId;
      this.track.setPointerCapture(e.pointerId);
      this.track.setAttribute('data-active','');
      this.move(e);
    }
    move(e){
      if(e.pointerId!==this.pointer)return;
      // A press close to the thumb is ambiguous until horizontal movement.
      // Clicking positions absolutely; dragging retains the original grip offset.
      if(this.pendingGrab){
        if(Math.abs(e.clientX-this.grabX)<3)return;
        this.pendingGrab=false;
      }
      const rect=this.rail.getBoundingClientRect();
      if(rect.width>0)this.update((e.clientX-this.offset-rect.left)/rect.width*100,true);
    }
    end(e){
      if(e.pointerId!==this.pointer)return;
      if(this.pendingGrab && Math.abs(e.clientX-this.grabX)<3){
        const rect=this.rail.getBoundingClientRect();
        if(rect.width>0)this.update((this.grabX-rect.left)/rect.width*100,true);
      }else this.move(e);
      this.finish();
    }
    finish(){
      if(this.pointer===null)return;
      const id=this.pointer;
      this.pointer=null;
      this.offset=0;
      this.pendingGrab=false;
      this.track.removeAttribute('data-active');
      if(this.track.hasPointerCapture(id))this.track.releasePointerCapture(id);
      this.paint();
    }
    update(value,emit){
      const v=normalize(value),changed=v!==this._value;
      this._value=v;this.paint();
      if(emit&&changed)this.dispatchEvent(new CustomEvent('volume-change',{detail:{value:v},bubbles:true,composed:true}));
    }
    paint(){
      const v=this._value,active=this.pointer!==null;
      this.input.value=String(v);this.input.setAttribute('aria-valuetext',v+'%');
      this.number.textContent=String(v);
      this.thumb.style.left=this.halo.style.left=v+'%';
      this.ticks.forEach((tick,i)=>{
        const d=i*2-v;
        tick.classList.toggle('selected',v>0&&d<=0);
        // Response stays local and symmetric; fill itself never lags or moves.
        const strength=active?Math.max(0,1-Math.abs(d)/8):0;
        tick.style.setProperty('--strength',String(strength*strength));
      });
      this.shadowRoot.querySelector('.wave1').style.display=v>0?'':'none';
      this.shadowRoot.querySelector('.wave2').style.display=v>=50?'':'none';
      this.shadowRoot.querySelector('.mute').style.display=v===0?'':'none';
      this.shadowRoot.querySelector('.mute').toggleAttribute('hidden',v!==0);
    }
  }
  customElements.define('mk-volume-slider',VolumeSlider);
}

  return {
    markup,
    register: registerVolumeSlider,
    example(level, theme) {
      return `<mk-volume-slider theme="${theme}" value="${level}" label="音量"></mk-volume-slider>`;
    },
    mount(host, theme, changed) {
      host.innerHTML = markup + this.example(68, theme);
      this.register();
      const slider = host.querySelector('mk-volume-slider');
      slider.addEventListener('volume-change', changed);
      return {
        get value() { return slider.value; },
        setTheme(next) { slider.setAttribute('theme', next); }
      };
    },
    source(level, theme) {
      return `${markup}
${this.example(level, theme)}
<script>
${registerVolumeSlider}
registerVolumeSlider();
</script>`;
    },
    usage(level, theme) {
      return `${this.example(level, theme)}

<script>
const slider = document.querySelector('mk-volume-slider');
slider.addEventListener('volume-change', event => {
  console.log(event.detail.value);
});
</script>`;
    }
  };
})();
