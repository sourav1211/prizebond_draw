// =======================================================
// User Match — Vue.js 2
// =======================================================

pageReady(function () {
  var userMatch = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.general.match,
        currentUser: getSession() || {},
        draws: [],
        wins: [],
        selectedMatchDrawId: '',
        matchBusy: false,
        matchResults: [],
        matchTotal: 0,
        tableState: { page: 1, search: '', perPage: 10 }
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      self.loadData();
    },
    methods: {
      loadData: function () {
        var self = this;
        var dPromise = db.collection(CURL.drawMonthYear).get();
        var wPromise = db.collection(CURL.bondWonDetails)
          .where('wonUserId', '==', self.currentUser.id).get();

        withLoading(Promise.all([dPromise, wPromise]), LABELS.general.match.loading)
          .then(function (results) {
            self.draws = [];
            results[0].forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.draws.push(d);
            });
            self.draws.sort(function (a, b) {
              var yearDiff = (b.drawYear || '0').localeCompare(a.drawYear || '0');
              if (yearDiff !== 0) return yearDiff;
              return (b.drawMonth || '').localeCompare(a.drawMonth || '');
            });
            self.wins = [];
            results[1].forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.wins.push(d);
            });
            self.wins.sort(function (a, b) { return (b.wonMatchDate || '').localeCompare(a.wonMatchDate || ''); });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      matchAll: function () {
        var self = this;
        if (!self.selectedMatchDrawId) return;
        self.matchBusy = true;
        showSpinner(LABELS.general.match.matching);

        var drawId = self.selectedMatchDrawId;
        var userId = self.currentUser.id;

        var bondsPromise = db.collection(CURL.userBonds)
          .where('bondUserId', '==', userId).where('bondIsActive', '==', 1).get();
        var drawsPromise = db.collection(CURL.drawNumbers)
          .where('drawMonthYearId', '==', drawId).get();
        var historyPromise = db.collection(CURL.drawBondMatchingHistory)
          .where('historyDrawMonthYearId', '==', drawId).get();

        Promise.all([bondsPromise, drawsPromise, historyPromise])
          .then(function (results) {
            var bonds = [];
            results[0].forEach(function (doc) { var d = doc.data(); d.id = doc.id; bonds.push(d); });

            var drawNumbers = [];
            results[1].forEach(function (doc) { var d = doc.data(); d.id = doc.id; drawNumbers.push(d); });

            var historySet = {};
            results[2].forEach(function (doc) { historySet[doc.data().historyUserBondsId] = true; });

            var unmatchedBonds = bonds.filter(function (b) { return !historySet[b.id]; });

            if (unmatchedBonds.length === 0) {
              hideSpinner();
              self.matchBusy = false;
              alert(LABELS.general.match.allMatched);
              return;
            }

            var drawLookup = {};
            drawNumbers.forEach(function (d) { drawLookup[d.drawSerialNumber] = d; });

            var winsData = [];
            var batch = db.batch();

            unmatchedBonds.forEach(function (bond) {
              var matchedDraw = drawLookup[bond.bondSerialNumber];
              if (matchedDraw) {
                winsData.push({
                  wonBondDbId: bond.bondDbId, wonSerialNumber: bond.bondSerialNumber,
                  wonSerialNumberSequence: bond.bondSerialNumberSequence,
                  wonPrizeTier: matchedDraw.drawPrizeTier, wonPrizeAmount: matchedDraw.drawAmount
                });

                var wonRef = db.collection(CURL.bondWonDetails).doc();
                batch.set(wonRef, {
                  wonUserId: userId, wonBondId: bond.id, wonBondDbId: bond.bondDbId,
                  wonDrawNumbersId: matchedDraw.id, wonSerialNumber: bond.bondSerialNumber,
                  wonSerialNumberSequence: bond.bondSerialNumberSequence, wonPrizeTier: matchedDraw.drawPrizeTier,
                  wonPrizeAmount: Number(matchedDraw.drawAmount) || 0, wonMatchDate: getToday(),
                  wonIsEncashed: 0, wonEncashDate: '', wonInsertDate: getToday(), wonUpdateDate: getToday(),
                  wonInsertBy: userId, wonUpdateBy: userId
                });

                var bondRef = db.collection(CURL.userBonds).doc(bond.id);
                batch.update(bondRef, {
                  bondIsActive: 0, bondIsGotPrize: 1, bondDrawNumbersId: matchedDraw.id,
                  bondUpdateDate: getToday(), bondUpdateBy: userId
                });
              }

              var histRef = db.collection(CURL.drawBondMatchingHistory).doc();
              batch.set(histRef, {
                historyUserBondsId: bond.id, historyDrawMonthYearId: drawId,
                historyDate: getToday(), historyInsertDate: getToday(), historyInsertBy: userId
              });
            });

            return batch.commit().then(function () { return winsData; });
          })
          .then(function (winsData) {
            hideSpinner();
            self.matchBusy = false;
            self.matchResults = winsData || [];
            self.matchTotal = (winsData || []).reduce(function (sum, w) { return sum + Number(w.wonPrizeAmount); }, 0);

            return db.collection(CURL.bondWonDetails).where('wonUserId', '==', userId).get();
          })
          .then(function (snap) {
            self.wins = [];
            snap.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.wins.push(d);
            });
            self.wins.sort(function (a, b) { return (b.wonMatchDate || '').localeCompare(a.wonMatchDate || ''); });

            if (self.matchResults.length === 0) {
              Swal.fire({ icon: 'info', title: LABELS.general.match.noMatch, confirmButtonText: 'OK' });
            }
          })
          .catch(function (err) {
            hideSpinner();
            self.matchBusy = false;
            alert('Error: ' + err.message);
          });
      },
      encashWin: function (win) {
        if (!confirm(LABELS.general.match.confirmEncash + ' (' + this.formatNumber(win.wonPrizeAmount) + ' টাকা)')) return;
        var self = this;
        var today = getToday();

        db.collection(CURL.bondWonDetails).doc(win.id).update({
          wonIsEncashed: 1, wonEncashDate: today, wonUpdateDate: today, wonUpdateBy: self.currentUser.id
        })
          .then(function () {
            return db.collection(CURL.userBonds).doc(win.wonBondId).update({
              bondIsEncashThePrize: 1, bondCashEncashDate: today, bondUpdateDate: today, bondUpdateBy: self.currentUser.id
            });
          })
          .then(function () {
            return db.collection(CURL.bondWonDetails).where('wonUserId', '==', self.currentUser.id).get();
          })
          .then(function (snap) {
            self.wins = [];
            snap.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.wins.push(d);
            });
            self.wins.sort(function (a, b) { return (b.wonMatchDate || '').localeCompare(a.wonMatchDate || ''); });
            Swal.fire({ icon: 'success', title: LABELS.general.match.successEncash, confirmButtonText: 'OK' });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      }
    }
  });
});
