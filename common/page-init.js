// =======================================================
// Page Init — Loads header/footer, sets up sidebar/session
// Call pageReady(function() { new Vue({...}); });
// =======================================================

(function () {
  window.pageReady = function (callback) {
    var headerPromise = fetch('/common/header.html').then(function (r) { return r.text(); }).then(function (html) {
      document.getElementById('headerContainer').innerHTML = html;
    });
    var footerPromise = fetch('/common/footer.html').then(function (r) { return r.text(); }).then(function (html) {
      document.getElementById('footerContainer').innerHTML = html;
    });
    Promise.all([headerPromise, footerPromise]).then(function () {
      var mc = document.getElementById('mainContent');
      var pa = document.getElementById('pageApp');
      if (mc && pa) {
        mc.appendChild(pa);
        var ft = document.createElement('div');
        ft.className = 'app-footer';
        ft.textContent = 'Developed by : S.M.FAZLE RABBI';
        mc.appendChild(ft);
      }
      var user = getSession();
      if (!user) {
        window.location.href = '/login.html';
        return;
      }
        var usernameEl = document.getElementById('headerUsername');
        if (usernameEl) usernameEl.textContent = user.userFullName || user.userName;
        var adminBadge = document.getElementById('headerAdminBadge');
        var adminMenu = document.getElementById('adminMenu');
        var generalMenu = document.getElementById('generalMenu');
        if (user.userIsAdmin) {
          if (adminBadge) adminBadge.style.display = 'inline';
          if (adminMenu) adminMenu.style.display = 'block';
        } else {
          if (generalMenu) generalMenu.style.display = 'block';
        }
        var logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
          logoutBtn.addEventListener('click', function () {
            clearSession();
            window.location.href = '/login.html';
          });
        }
        var sidebarToggler = document.getElementById('sidebarToggler');
        var sidebar = document.getElementById('sidebar');
        var backdrop = document.getElementById('sidebarBackdrop');
        var mainContent = document.getElementById('mainContent');
        if (sidebarToggler && sidebar) {
          sidebarToggler.addEventListener('click', function () {
            sidebar.classList.toggle('sidebar-open');
            if (backdrop) backdrop.classList.toggle('show');
          });
        }
        if (backdrop && sidebar) {
          backdrop.addEventListener('click', function () {
            sidebar.classList.remove('sidebar-open');
            backdrop.classList.remove('show');
          });
        }
        if (mainContent && sidebar) {
          mainContent.addEventListener('click', function () {
            sidebar.classList.remove('sidebar-open');
            if (backdrop) backdrop.classList.remove('show');
          });
        }
        // Draw menu toggle
        var drawParent = document.getElementById('menuDrawParent');
        var drawChildren = document.getElementById('menuDrawChildren');
        if (drawParent && drawChildren) {
          drawParent.addEventListener('click', function () {
            var arrow = drawParent.querySelector('.menu-arrow');
            var isVisible = window.getComputedStyle(drawChildren).display !== 'none';
            if (arrow) arrow.classList.toggle('open');
            drawChildren.style.display = isVisible ? 'none' : 'block';
          });
        }
        // Highlight active menu
        var path = window.location.pathname;
        var page = path.substring(path.lastIndexOf('/') + 1);
        var menuMap = {
          'dashboard.html': ['menuAdminDashboard', 'menuGeneralDashboard'],
          'draws.html': ['menuAdminDraws'],
          'draw-numbers-list.html': ['menuAdminDrawNumbers'],
          'draw-numbers.html': ['menuAdminDrawNumbers'],
          'draw-numbers-view.html': ['menuAdminDrawNumbers'],
          'users.html': ['menuAdminUsers'],
          'bondBeneficiary.html': ['menuGeneralBondBeneficiary'],
          'bonds.html': ['menuGeneralBonds'],
          'match.html': ['menuGeneralMatch'],
          'publishedDrawList.html': ['menuGeneralPublishedDraws'],
          'pending-drilldown.html': ['menuGeneralMatch'],
          'pending-details.html': ['menuGeneralMatch']
        };
        var ids = menuMap[page] || [];
        ids.forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.classList.add('active');
        });
        if (callback) callback();
        // Floating refresh button (after login only)
        injectRefreshButton();
      }
    );
  };
  // Floating refresh button — right middle, reveals on click, then refreshes
  function injectRefreshButton() {
    var existing = document.getElementById('floatingRefreshWrap');
    if (existing) return;
    var wrap = document.createElement('div');
    wrap.id = 'floatingRefreshWrap';
    wrap.innerHTML =
      '<div id="refreshTab" class="refresh-tab" title="রিফ্রেশ"><img src="/arrow_icon.svg" width="24" height="24" alt="refresh"></div>' +
      // '<div id="refreshTab" class="refresh-tab" title="রিফ্রেশ">⟳</div>' +
      '<div id="refreshPanel" class="refresh-panel"><button id="refreshBtn" class="refresh-btn">⟳ রিফ্রেশ</button></div>';
    document.body.appendChild(wrap);
    document.getElementById('refreshTab').addEventListener('click', function () {
      wrap.classList.toggle('open');
    });
    document.getElementById('refreshBtn').addEventListener('click', function () {
      window.location.reload();
    });
    // Close on click outside
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) wrap.classList.remove('open');
    });
  }
})();
