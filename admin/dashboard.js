// =======================================================
// Admin Dashboard — Vue.js 2
// =======================================================

pageReady(function () {
  var adminDashboard = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.admin.dashboard,
        dashboard: { totalUsers: 0, totalDraws: 0 },
        infoModalTitle: '',
        infoModalBody: ''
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
    methods: {
      showInfoModal: function (key) {
        var info = {
          totalUsers: { title: 'মোট ব্যবহারকারী', body: 'সিস্টেমে নিবন্ধিত মোট <strong>ব্যবহারকারী</strong>র সংখ্যা।<br><br>ব্যবহারকারী ম্যানেজ করতে কার্ডে ক্লিক করুন।' },
          totalDraws: { title: 'মোট ড্র', body: 'সংরক্ষিত মোট <strong>ড্র নম্বর</strong>ের সংখ্যা।<br><br>ড্র ম্যানেজ করতে কার্ডে ক্লিক করুন।' }
        };
        var d = info[key] || { title: 'তথ্য', body: '' };
        this.infoModalTitle = d.title;
        this.infoModalBody = d.body;
        var el = document.getElementById('infoModal');
        if (el) { var modal = new bootstrap.Modal(el); modal.show(); }
      }
    }
  });
});
