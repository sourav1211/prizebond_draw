// =======================================================
// Admin Dashboard — Vue.js 2
// =======================================================

pageReady(function () {
  var adminDashboard = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.admin.dashboard,
        dashboard: { totalUsers: 0, totalDraws: 0 }
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';

      withLoading(Promise.all([
        db.collection(CURL.users).get(),
        db.collection(CURL.drawMonthYear).get()
      ]), 'ড্যাশবোর্ড লোড হচ্ছে...').then(function (results) {
        self.dashboard.totalUsers = results[0].size;
        self.dashboard.totalDraws = results[1].size;
      }).catch(function (err) {
        alert('Error: ' + err.message);
      });
    },
    methods: {}
  });
});
