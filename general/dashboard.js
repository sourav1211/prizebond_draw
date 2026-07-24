// =======================================================
// General User Dashboard — Vue.js 2
// =======================================================

pageReady(function () {
  var userDashboard = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.general.dashboard,
        currentUser: getSession() || {},
        dashboard: { activeBonds: 0, pendingCount: 0, totalWins: 0 },
        infoModalTitle: '',
        infoModalBody: ''
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      self.loadDashboard();
    },
    methods: {
      showInfoModal: function (key) {
        var info = {
          activeBonds: { title: 'সক্রিয় বন্ড', body: 'আপনার বর্তমান <strong>সক্রিয়</strong> বন্ডের সংখ্যা। এই বন্ডগুলো ড্র ফলাফলে যাচাইয়ের জন্য প্রস্তুত।<br><br>বন্ড যোগ/ম্যানেজ করতে কার্ডে ক্লিক করুন।' },
          pending: { title: 'পেন্ডিং ড্র', body: 'যেসংখ্যক ড্রতে আপনার <strong>সক্রিয় বন্ড</strong> এখনো যাচাই করা হয়নি।<br><br>পেন্ডিং ড্র দেখতে কার্ডে ক্লিক করুন।' },
          wins: { title: 'বিজয়ী বন্ড', body: 'আপনার <strong>বিজয়ী</strong> বন্ডের মোট সংখ্যা। এই বন্ডগুলো পুরস্কার জিতেছে।<br><br>ফলাফল যাচাই করতে কার্ডে ক্লিক করুন।' }
        };
        var d = info[key] || { title: 'তথ্য', body: '' };
        this.infoModalTitle = d.title;
        this.infoModalBody = d.body;
        var el = document.getElementById('infoModal');
        if (el) { var modal = new bootstrap.Modal(el); modal.show(); }
      },
      loadDashboard: function () {
        var self = this;
        var userId = self.currentUser.id;
        if (!userId) return;

        var activePromise = db.collection(CURL.userBonds)
          .where('bondUserId', '==', userId).where('bondIsActive', '==', 1).get();
        var winPromise = db.collection(CURL.userBonds)
          .where('bondUserId', '==', userId).where('bondIsGotPrize', '==', 1).get();
        var drawPromise = db.collection(CURL.drawMonthYear).get();
        var historyPromise = db.collection(CURL.drawBondMatchingHistory).get();

        withLoading(Promise.all([activePromise, winPromise, drawPromise, historyPromise]), LABELS.general.dashboard.loading)
          .then(function (results) {
            self.dashboard.activeBonds = results[0].size;
            self.dashboard.totalWins = results[1].size;
            var draws = results[2];
            var allHistory = results[3];
            var pendingCount = 0;
            var activeBondsList = [];
            results[0].forEach(function (doc) { activeBondsList.push(doc.id); });
            var totalActiveBonds = activeBondsList.length;

            draws.forEach(function (dDoc) {
              var drawId = dDoc.id;
              var matchedCount = 0;
              allHistory.forEach(function (hDoc) {
                var h = hDoc.data();
                if (h.historyDrawMonthYearId === drawId && activeBondsList.indexOf(h.historyUserBondsId) >= 0) {
                  matchedCount++;
                }
              });
              if (matchedCount < totalActiveBonds) pendingCount++;
            });

            self.dashboard.pendingCount = pendingCount;
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      }
    }
  });
});
