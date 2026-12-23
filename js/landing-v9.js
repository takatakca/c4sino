/* Landing FR/EN/ES (Matt 2026-12-23): browser detection, FR default */
(function(){
  var saved=null; try{saved=localStorage.getItem('c4.lang')}catch(e){}
  var nav=(navigator.language||'fr').slice(0,2);
  var lang=saved||(['fr','en','es'].indexOf(nav)>=0?nav:'fr');
  function apply(l){
    lang=l; document.documentElement.lang=l==='fr'?'fr-CA':l;
    document.querySelectorAll('[data-fr]').forEach(function(n){
      n.textContent=n.getAttribute('data-'+l)||n.getAttribute('data-fr');
    });
    document.querySelectorAll('.langs button').forEach(function(b){
      b.classList.toggle('on',b.dataset.lang===l);
    });
    try{localStorage.setItem('c4.lang',l)}catch(e){}
  }
  document.querySelectorAll('.langs button').forEach(function(b){
    b.addEventListener('click',function(){apply(b.dataset.lang)});
  });
  apply(lang);
})();
