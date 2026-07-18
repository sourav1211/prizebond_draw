// =======================================================
// Pending Details (Level 2) — Vue.js 2
// =======================================================

pageReady(function () {
  var pendingDetails = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.general.pendingDetails,
        currentUser: getSession() || {},
        draw: {},
        bonds: [],
        tableState: { page: 1, search: '', perPage: 10 }
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      var drawId = getQueryParam('drawId');
      if (drawId) {
        var userId = self.currentUser.id;
        var drawPromise = db.collection(CURL.drawMonthYear).doc(drawId).get();
        var bondsPromise = db.collection(CURL.userBonds).where('bondUserId', '==', userId).where('bondIsActive', '==', 1).get();

        withLoading(Promise.all([drawPromise, bondsPromise]), 'লোড হচ্ছে...')
          .then(function (results) {
            if (results[0].exists) {
              var d = results[0].data();
              d.id = results[0].id;
              self.draw = d;
            }
            var bonds = [];
            results[1].forEach(function (doc) {
              var b = doc.data();
              b.id = doc.id;
              bonds.push(b);
            });
            bonds.sort(function (a, b) { return (a.bondDbId || '').localeCompare(b.bondDbId || ''); });

            return db.collection(CURL.drawBondMatchingHistory)
              .where('historyDrawMonthYearId', '==', drawId)
              .get()
              .then(function (hSnap) {
                var historySet = {};
                hSnap.forEach(function (doc) { historySet[doc.data().historyUserBondsId] = true; });
                self.bonds = bonds.map(function (b) {
                  b.drawDone = !!historySet[b.id];
                  return b;
                });
              });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      }
    },
    methods: {}
  });
});
