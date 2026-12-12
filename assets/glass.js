/* JADUCK · glass tap ripple: a clear lens that swells from the touch point, with a thin water ring behind it */
(function(){
  if (window.__jaduckGlass) return; window.__jaduckGlass = true;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var ease = 'cubic-bezier(.2,.8,.2,1)';
  function drop(x, y, cls, size, dur, delay){
    var d = document.createElement('span');
    d.className = 'glass-ripple' + (cls ? ' ' + cls : '');
    d.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(.2)';
    document.body.appendChild(d);
    var a = d.animate([
      {transform:'translate('+x+'px,'+y+'px) scale(.2)', opacity:0.0},
      {transform:'translate('+x+'px,'+y+'px) scale('+(size*.45)+')', opacity:1, offset:.25},
      {transform:'translate('+x+'px,'+y+'px) scale('+size+')', opacity:0}
    ], {duration:dur, delay:delay, easing:ease, fill:'both'});
    a.onfinish = function(){ d.remove(); };
    setTimeout(function(){ if (d.isConnected) d.remove(); }, dur + delay + 400);
  }
  document.addEventListener('pointerdown', function(e){
    if (e.button && e.button !== 0) return;
    var x = e.clientX, y = e.clientY;
    drop(x, y, '', 1.0, 620, 0);        // glass lens
    drop(x, y, 'ring', 1.7, 900, 70);   // water ring
  }, {passive:true});
})();
