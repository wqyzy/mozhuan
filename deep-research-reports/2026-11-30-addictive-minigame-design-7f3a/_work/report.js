(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-list a'));
  var map = {};
  var secs = [];
  links.forEach(function (a) {
    var el = document.querySelector(a.getAttribute('href'));
    if (el) { map[el.id] = a; secs.push(el); }
  });
  if ('IntersectionObserver' in window && secs.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (l) { l.classList.remove('is-active'); });
          var a = map[en.target.id];
          if (a) a.classList.add('is-active');
        }
      });
    }, { rootMargin: '-15% 0px -70% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  }

  var KEY = 'magicbrick-mvp-checklist-v1';
  var items = Array.prototype.slice.call(document.querySelectorAll('.ck-item'));
  var bar = document.querySelector('.ck-bar > i');
  var count = document.querySelector('.ck-count');
  function refresh() {
    var done = items.filter(function (li) { return li.querySelector('input').checked; }).length;
    if (count) count.textContent = '已完成 ' + done + ' / ' + items.length;
    if (bar) bar.style.width = (items.length ? (done / items.length * 100) : 0) + '%';
  }
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || '[]');
    items.forEach(function (li, idx) {
      var cb = li.querySelector('input');
      if (saved.indexOf(idx) >= 0) { cb.checked = true; li.classList.add('ck-done'); }
      cb.addEventListener('change', function () {
        li.classList.toggle('ck-done', cb.checked);
        var arr = [];
        items.forEach(function (l2, j2) { if (l2.querySelector('input').checked) arr.push(j2); });
        try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) {}
        refresh();
      });
    });
  } catch (e) {}
  refresh();
  var reset = document.querySelector('.ck-reset');
  if (reset) reset.addEventListener('click', function () {
    items.forEach(function (li) { li.querySelector('input').checked = false; li.classList.remove('ck-done'); });
    try { localStorage.removeItem(KEY); } catch (e) {}
    refresh();
  });
})();
