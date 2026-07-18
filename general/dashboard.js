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
        dashboard: { activeBonds: 0, pendingCount: 0, totalWins: 0 }
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      self.loadDashboard();
    },
    methods: {
      loadDashboard: function () {
        var self = this;
        var userId = self.currentUser.id;
        if (!userId) return;

        var activePromise = db.collection(CURL.userBonds)
          .where('bondUserId', '==', userId).where('bondIsActive', '==', 1).get();
        var winPromise = db.collection(CURL.userBonds)
          .where('bondUserId', '==', userId).where('bondIsGotPrize', '==', 1).get();
        var drawPromise = db.collection(CURL.drawMonthYear).get();
        var allBondsPromise = db.collection(CURL.userBonds)
          .where('bondUserId', '==', userId).get();
        var historyPromise = db.collection(CURL.drawBondMatchingHistory).get();

        withLoading(Promise.all([activePromise, winPromise, drawPromise, allBondsPromise, historyPromise]), LABELS.general.dashboard.loading)
          .then(function (results) {
            self.dashboard.activeBonds = results[0].size;
            self.dashboard.totalWins = results[1].size;
            var draws = results[2];
            var allBonds = results[3];
            var allHistory = results[4];
            var pendingCount = 0;
            var bondsList = [];
            allBonds.forEach(function (doc) { bondsList.push(doc.id); });
            var totalBonds = bondsList.length;

            draws.forEach(function (dDoc) {
              var drawId = dDoc.id;
              var matchedCount = 0;
              allHistory.forEach(function (hDoc) {
                var h = hDoc.data();
                if (h.historyDrawMonthYearId === drawId && bondsList.indexOf(h.historyUserBondsId) >= 0) {
                  matchedCount++;
                }
              });
              if (matchedCount < totalBonds) pendingCount++;
            });

            self.dashboard.pendingCount = pendingCount;
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      }
    }
  });
});
