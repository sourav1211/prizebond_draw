// =======================================================
// Pending Drilldown (Level 1) — Vue.js 2
// =======================================================

pageReady(function () {
  var pendingDrilldown = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.general.pending,
        currentUser: getSession() || {},
        rows: [],
        tableState: { page: 1, search: '', perPage: 10 }
      };
    },
    mounted: function () {
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      this.loadData();
    },
    methods: {
      loadData: function () {
        var self = this;
        var userId = self.currentUser.id;

        var drawsPromise = db.collection(CURL.drawMonthYear).get();
        var bondsPromise = db.collection(CURL.userBonds).where('bondUserId', '==', userId).get();
        var historyPromise = db.collection(CURL.drawBondMatchingHistory).get();
        var drawNumsPromise = db.collection(CURL.drawNumbers).get();

        withLoading(Promise.all([drawsPromise, bondsPromise, historyPromise, drawNumsPromise]), 'লোড হচ্ছে...')
          .then(function (results) {
            var draws = [];
            results[0].forEach(function (doc) { var d = doc.data(); d.id = doc.id; draws.push(d); });
            draws.sort(function (a, b) {
              var pa = (a.drawPublishDate || '').split('-');
              var pb = (b.drawPublishDate || '').split('-');
              var da = new Date(pa[2], pa[1] - 1, pa[0]);
              var db = new Date(pb[2], pb[1] - 1, pb[0]);
              return db - da;
            });

            var bonds = [];
            results[1].forEach(function (doc) { var d = doc.data(); if (d.bondIsActive == 1) { d.id = doc.id; bonds.push(d); } });

            var allHistory = [];
            results[2].forEach(function (doc) { allHistory.push(doc.data()); });

            var drawNumsMap = {};
            results[3].forEach(function (doc) {
              var d = doc.data();
              drawNumsMap[d.drawMonthYearId] = (drawNumsMap[d.drawMonthYearId] || 0) + 1;
            });

            var bondIds = bonds.map(function (b) { return b.id; });
            var totalBonds = bondIds.length;

            self.rows = draws.map(function (d) {
              var matchedCount = 0;
              allHistory.forEach(function (h) {
                if (h.historyDrawMonthYearId === d.id && bondIds.indexOf(h.historyUserBondsId) >= 0) matchedCount++;
              });
              return {
                id: d.id, drawNumber: d.drawNumber, drawMonth: d.drawMonth, drawYear: d.drawYear,
                totalDrawCount: drawNumsMap[d.id] || 0, totalBondCount: totalBonds,
                pendingCount: totalBonds - matchedCount
              };
            });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      showDetails: function (draw) {
        window.location.href = 'pending-details.html?drawId=' + draw.id;
      }
    }
  });
});
