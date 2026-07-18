// =======================================================
// Login Page — Vue.js 2
// =======================================================

// Animated stars on canvas
(function () {
  var canvas = document.getElementById('starsCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var stars = [];
  var W, H;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  for (var i = 0; i < 80; i++) {
    stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 2 + 0.5,
      dx: (Math.random() - 0.5) * 0.3,
      dy: (Math.random() - 0.5) * 0.3,
      a: Math.random() * 0.8 + 0.2
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    stars.forEach(function (s) {
      s.x += s.dx;
      s.y += s.dy;
      if (s.x < 0) s.x = W;
      if (s.x > W) s.x = 0;
      if (s.y < 0) s.y = H;
      if (s.y > H) s.y = 0;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 153, 102, ' + s.a + ')';
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }
  draw();
})();

// Login Vue
var loginApp = new Vue({
  el: '#app',
  data: function () {
    return {
      firebaseInitError: firebaseInitError || null,
      loginError: '',
      loginBusy: false,
      loginForm: { userName: '', password: '' }
    };
  },
  mounted: function () {
    // Clear any existing session
    clearSession();
    // Hide pre-app loading
    var pre = document.getElementById('pre-app-loading');
    if (pre) pre.style.display = 'none';
  },
  methods: {
    doLogin: function () {
      var self = this;
      self.loginError = '';
      self.loginBusy = true;
      showSpinner(LABELS.default.login.loggingIn);

      if (!db) {
        hideSpinner();
        self.loginBusy = false;
        self.loginError = LABELS.default.login.errorFirebase;
        return;
      }

      db.collection(CURL.users)
        .where('userName', '==', self.loginForm.userName)
        .where('userPassword', '==', self.loginForm.password)
        .get()
        .then(function (snapshot) {
          hideSpinner();
          self.loginBusy = false;
          if (snapshot.empty) {
            self.loginError = LABELS.default.login.errorAuth;
            return;
          }
          var doc = snapshot.docs[0];
          var data = doc.data();
          data.id = doc.id;
          saveSession(data);
          self.loginForm.userName = '';
          self.loginForm.password = '';
          if (data.userIsAdmin) {
            window.location.href = '/admin/dashboard.html';
          } else {
            window.location.href = '/general/dashboard.html';
          }
        })
        .catch(function (err) {
          hideSpinner();
          self.loginBusy = false;
          self.loginError = 'লগইন ব্যর্থ: ' + err.message;
        });
    }
  }
});
