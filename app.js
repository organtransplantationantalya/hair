/* ============================================================
   ANTALYA HAIR & ESTETİK — interactions
   ============================================================ */
(function(){
  'use strict';

  /* ---- inject logo into all .brand elements ---- */
  document.querySelectorAll('.brand').forEach(function(b){
    var img=document.createElement('img');
    img.src='images/logo-icon.png';
    img.alt='Hair Transplant Antalya';
    img.className='brand-logo';
    b.insertBefore(img,b.firstChild);
  });

  /* ---- sticky header shadow ---- */
  var nav = document.querySelector('header.nav');
  if(nav){
    var onScroll=function(){ nav.classList.toggle('scrolled', window.scrollY>10); };
    window.addEventListener('scroll',onScroll,{passive:true}); onScroll();
  }

  /* ---- mobile drawer ---- */
  var drawer=document.getElementById('drawer');
  document.querySelectorAll('[data-open-menu]').forEach(function(b){
    b.addEventListener('click',function(){ drawer&&drawer.classList.add('open'); });
  });
  if(drawer){
    drawer.querySelectorAll('[data-close-menu],.scrim,.panel a').forEach(function(el){
      el.addEventListener('click',function(){ drawer.classList.remove('open'); });
    });
  }

  /* ---- RU / EN i18n toggle ---- */
  function setLang(lang){
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-en]').forEach(function(el){
      if(!el.hasAttribute('data-ru')) el.setAttribute('data-ru', el.innerHTML);
      el.innerHTML = (lang==='en') ? el.getAttribute('data-en') : el.getAttribute('data-ru');
    });
    document.querySelectorAll('[data-en-ph]').forEach(function(el){
      if(!el.hasAttribute('data-ru-ph')) el.setAttribute('data-ru-ph', el.getAttribute('placeholder')||'');
      el.setAttribute('placeholder', (lang==='en') ? el.getAttribute('data-en-ph') : el.getAttribute('data-ru-ph'));
    });
    document.querySelectorAll('[data-en-href]').forEach(function(el){
      if(!el.hasAttribute('data-ru-href')) el.setAttribute('data-ru-href', el.getAttribute('href')||'');
      el.setAttribute('href', (lang==='en') ? el.getAttribute('data-en-href') : el.getAttribute('data-ru-href'));
    });
    document.querySelectorAll('[data-en-html]').forEach(function(el){
      if(!el.hasAttribute('data-ru-html')) el.setAttribute('data-ru-html', el.getAttribute(el.hasAttribute('title')?'title':'aria-label')||'');
    });
    document.querySelectorAll('.langs button,.d-langs button').forEach(function(b){
      b.classList.toggle('on', b.dataset.lang===lang);
    });
    try{ localStorage.setItem('ahe_lang', lang); }catch(e){}
  }
  document.querySelectorAll('.langs button,.d-langs button').forEach(function(b){
    b.addEventListener('click',function(){ setLang(b.dataset.lang); });
  });
  var savedLang='ru';
  try{ savedLang = localStorage.getItem('ahe_lang') || 'ru'; }catch(e){}
  setLang(savedLang);

  /* ---- reveal on scroll ---- */
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} });
  },{threshold:.12});
  document.querySelectorAll('.reveal').forEach(function(el){ io.observe(el); });

  /* ---- before / after sliders ---- */
  document.querySelectorAll('.ba').forEach(function(ba){
    var before=ba.querySelector('.ba-before');
    var inner=ba.querySelector('.ba-before-inner');
    var handle=ba.querySelector('.ba-handle');
    if(!before||!handle) return;
    var pos=50, dragging=false;
    function syncWidth(){ if(inner) inner.style.width=ba.clientWidth+'px'; }
    function set(p){ pos=Math.max(0,Math.min(100,p)); before.style.width=pos+'%'; handle.style.left=pos+'%'; }
    function fromEvent(e){
      var r=ba.getBoundingClientRect();
      var x=(e.touches?e.touches[0].clientX:e.clientX)-r.left;
      set(x/r.width*100);
    }
    handle.addEventListener('mousedown',function(){dragging=true;});
    handle.addEventListener('touchstart',function(){dragging=true;},{passive:true});
    window.addEventListener('mouseup',function(){dragging=false;});
    window.addEventListener('touchend',function(){dragging=false;});
    window.addEventListener('mousemove',function(e){ if(dragging){e.preventDefault();fromEvent(e);} });
    window.addEventListener('touchmove',function(e){ if(dragging){fromEvent(e);} },{passive:true});
    ba.addEventListener('click',function(e){ if(e.target.closest('.ba-handle'))return; fromEvent(e); });
    var ro=new ResizeObserver(syncWidth); ro.observe(ba);
    syncWidth(); set(50);
  });

  /* ---- graft calculator ---- */
  var calc=document.getElementById('calc');
  if(calc){
    var ZONES={
      hairline:{name:'Передняя линия',grafts:1200},
      frontal:{name:'Лобная зона',grafts:1600},
      midscalp:{name:'Средняя зона',grafts:1400},
      crown:{name:'Макушка',grafts:1800},
      templeL:{name:'Левый висок',grafts:600},
      templeR:{name:'Правый висок',grafts:600}
    };
    var METHODS={ fue:{name:'Sapphire FUE',price:1.1}, dhi:{name:'DHI Choi',price:1.4}, hybrid:{name:'Hybrid',price:1.25} };
    var selected={}, method='fue';
    var zonesBox=calc.querySelector('.calc-zones');
    var elGrafts=calc.querySelector('[data-grafts]');
    var elPriceLow=calc.querySelector('[data-price-low]');
    var elPriceHigh=calc.querySelector('[data-price-high]');

    function render(){
      // svg zones
      calc.querySelectorAll('.zone').forEach(function(z){
        z.classList.toggle('on', !!selected[z.dataset.zone]);
      });
      // chips
      var keys=Object.keys(selected);
      if(!keys.length){ zonesBox.innerHTML='<span class="empty">Выберите зоны на схеме головы →</span>'; }
      else{
        zonesBox.innerHTML=keys.map(function(k){
          return '<span class="chip">'+ZONES[k].name+'<button data-rm="'+k+'" aria-label="Удалить">×</button></span>';
        }).join('');
      }
      // totals
      var g=keys.reduce(function(s,k){return s+ZONES[k].grafts;},0);
      var p=METHODS[method].price;
      elGrafts.textContent=g.toLocaleString('ru-RU');
      elPriceLow.textContent='€'+Math.round(g*p*0.9).toLocaleString('ru-RU');
      elPriceHigh.textContent='€'+Math.round(g*p*1.1).toLocaleString('ru-RU');
    }
    calc.querySelectorAll('.zone').forEach(function(z){
      z.addEventListener('click',function(){
        var k=z.dataset.zone;
        if(selected[k]) delete selected[k]; else selected[k]=true;
        render();
      });
    });
    zonesBox.addEventListener('click',function(e){
      var rm=e.target.closest('[data-rm]'); if(rm){ delete selected[rm.dataset.rm]; render(); }
    });
    calc.querySelectorAll('.method-opts button').forEach(function(b){
      b.addEventListener('click',function(){
        calc.querySelectorAll('.method-opts button').forEach(function(x){x.classList.remove('on');});
        b.classList.add('on'); method=b.dataset.method; render();
      });
    });
    render();
  }

  /* ---- consultation form: file upload + submit ---- */
  var MAX_BYTES = 25 * 1024 * 1024;            // 25 MB
  var ALLOWED = ['image/jpeg','image/png','image/webp','image/heic','image/heif',
                 'video/mp4','video/quicktime','video/webm','video/x-msvideo'];
  function fmtSize(b){
    if(b < 1024) return b + ' B';
    if(b < 1048576) return (b/1024).toFixed(0) + ' KB';
    return (b/1048576).toFixed(1) + ' MB';
  }

  document.querySelectorAll('.cform').forEach(function(card){
    var form=card.querySelector('form'); if(!form)return;
    var fileInput = form.querySelector('input[type="file"]');
    var upFg      = form.querySelector('.up-fg');
    var dropZone  = form.querySelector('.upload');
    var filePane  = form.querySelector('.up-file');
    var nameEl    = form.querySelector('.up-name');
    var sizeEl    = form.querySelector('.up-size');
    var removeBtn = form.querySelector('.up-remove');
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitTxt = submitBtn ? submitBtn.innerHTML : '';

    function clearFileErr(){ if(upFg) upFg.classList.remove('invalid'); }
    function showFileErr(){ if(upFg) upFg.classList.add('invalid'); }

    function validateFile(file){
      if(!file) return true;
      var type = file.type || '';
      var typeOk = ALLOWED.indexOf(type) !== -1 ||
                   (/\.(jpe?g|png|webp|heic|heif|mp4|mov|webm|avi)$/i).test(file.name);
      if(!typeOk || file.size > MAX_BYTES){ showFileErr(); return false; }
      clearFileErr();
      return true;
    }

    function showSelected(file){
      if(nameEl) nameEl.textContent = file.name;
      if(sizeEl) sizeEl.textContent = fmtSize(file.size);
      if(dropZone) dropZone.hidden = true;
      if(filePane) filePane.hidden = false;
    }
    function resetFile(keepErr){
      if(fileInput) fileInput.value = '';
      if(dropZone) dropZone.hidden = false;
      if(filePane) filePane.hidden = true;
      if(!keepErr) clearFileErr();
    }

    if(fileInput){
      fileInput.addEventListener('change',function(){
        var file = fileInput.files && fileInput.files[0];
        if(!file){ resetFile(false); return; }
        if(validateFile(file)) showSelected(file); else resetFile(true);
      });
    }
    if(removeBtn) removeBtn.addEventListener('click', function(){ resetFile(false); });

    /* drag & drop */
    if(dropZone){
      ['dragenter','dragover'].forEach(function(ev){
        dropZone.addEventListener(ev,function(e){ e.preventDefault(); dropZone.classList.add('drag'); });
      });
      ['dragleave','drop'].forEach(function(ev){
        dropZone.addEventListener(ev,function(e){ e.preventDefault(); dropZone.classList.remove('drag'); });
      });
      dropZone.addEventListener('drop',function(e){
        var dt = e.dataTransfer; if(!dt || !dt.files || !dt.files.length) return;
        var file = dt.files[0];
        if(validateFile(file)){
          if(fileInput){ fileInput.files = dt.files; }
          showSelected(file);
        } else { resetFile(true); }
      });
    }

    /* live-clear required errors */
    form.querySelectorAll('[required]').forEach(function(inp){
      inp.addEventListener('input',function(){ inp.closest('.fg').classList.remove('invalid'); });
    });

    form.addEventListener('submit',function(e){
      e.preventDefault();
      var ok=true;
      form.querySelectorAll('[required]').forEach(function(inp){
        var fg=inp.closest('.fg'); var val=inp.value.trim();
        var bad=!val || (inp.type==='tel' && val.replace(/\D/g,'').length<7) ||
                (inp.type==='email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val));
        fg.classList.toggle('invalid',bad);
        if(bad)ok=false;
      });
      var file = fileInput && fileInput.files && fileInput.files[0];
      if(file && !validateFile(file)) ok=false;
      if(!ok) return;

      var fd = new FormData(form);
      fd.append('page', location.pathname.split('/').pop() || 'index.html');
      fd.append('lang', document.documentElement.lang || 'ru');

      if(submitBtn){ submitBtn.disabled=true; submitBtn.classList.add('loading'); }

      fetch('send.php', { method:'POST', body: fd })
        .then(function(r){ return r.json().catch(function(){ return {ok:false}; }).then(function(d){ return {status:r.status, d:d}; }); })
        .then(function(res){
          if(res.status >= 200 && res.status < 300 && res.d && res.d.ok){
            card.classList.add('sent');
          } else {
            showFormError(res.d && res.d.error);
          }
        })
        .catch(function(){ showFormError(); })
        .finally(function(){
          if(submitBtn){ submitBtn.disabled=false; submitBtn.classList.remove('loading'); submitBtn.innerHTML=submitTxt; }
        });
    });

    function showFormError(msg){
      var en = document.documentElement.lang === 'en';
      var box = form.querySelector('.form-error');
      if(!box){
        box = document.createElement('p');
        box.className = 'form-error';
        submitBtn.parentNode.insertBefore(box, submitBtn.nextSibling);
      }
      box.textContent = msg || (en
        ? 'Could not send the request. Please try again or contact us on WhatsApp.'
        : 'Не удалось отправить заявку. Попробуйте ещё раз или напишите нам в WhatsApp.');
      box.style.display='block';
    }
  });

  /* ---- FAQ accordion ---- */
  document.querySelectorAll('.faq-item').forEach(function(item){
    var q=item.querySelector('.faq-q'); var a=item.querySelector('.faq-a');
    q.addEventListener('click',function(){
      var open=item.classList.toggle('open');
      a.style.maxHeight=open?(a.scrollHeight+'px'):'0';
    });
  });

  /* ---- count-up stats ---- */
  var counted=false;
  var band=document.querySelector('.band');
  if(band){
    var cio=new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(e.isIntersecting && !counted){ counted=true;
          band.querySelectorAll('[data-count]').forEach(function(el){
            var end=parseFloat(el.dataset.count), suf=el.dataset.suffix||'', t0=null;
            function step(ts){ if(!t0)t0=ts; var p=Math.min((ts-t0)/1400,1);
              var v=Math.floor((1-Math.pow(1-p,3))*end);
              el.textContent=v.toLocaleString('ru-RU')+suf;
              if(p<1)requestAnimationFrame(step); else el.textContent=end.toLocaleString('ru-RU')+suf;
            }
            requestAnimationFrame(step);
          });
        }
      });
    },{threshold:.4});
    cio.observe(band);
  }
})();
