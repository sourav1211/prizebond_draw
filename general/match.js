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
        tableState: { page: 1, search: '', perPage: 10 },
        // Draw detail (right column)
        selectedDrawDetail: null,
        drawBonds: [],
        drawTableState: { page: 1, search: '', perPage: 10, statusFilter: 'all' },
        showDrawDetail: false,
        drawPendingCount: 0
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      self.loadData();
    },
    watch: {
      'drawTableState.statusFilter': function () { this.drawTableState.page = 1; },
      'drawTableState.search': function () { this.drawTableState.page = 1; }
    },
    computed: {
      filteredDrawBonds: function () {
        var f = this.drawTableState.statusFilter;
        if (f === 'all') return this.drawBonds;
        var self = this;
        return this.drawBonds.filter(function (b) {
          if (f === 'done') return b.drawDone;
          if (f === 'pending') return !b.drawDone;
          return true;
        });
      }
    },
    methods: {
      showInfoModal: function () {
        var el = document.getElementById('infoModal');
        if (el) { var modal = new bootstrap.Modal(el); modal.show(); }
      },
      loadData: function () {
        var self = this;
        var dPromise = db.collection(CURL.drawMonthYear).where('drawIsValid', '==', 1).get();
        var wPromise = db.collection(CURL.bondWonDetails)
          .where('wonUserId', '==', self.currentUser.id).get();
        var dnPromise = db.collection(CURL.drawNumbers).get();

        withLoading(Promise.all([dPromise, wPromise, dnPromise]), LABELS.general.match.loading)
          .then(function (results) {
            self.draws = [];
            results[0].forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.draws.push(d);
            });
            self.draws.sort(function (a, b) {
              var pa = (a.drawPublishDate || '').split('-');
              var pb = (b.drawPublishDate || '').split('-');
              var da = new Date(pa[2], pa[1] - 1, pa[0]);
              var db = new Date(pb[2], pb[1] - 1, pb[0]);
              return db - da;
            });

            var dnMap = {};
            results[2].forEach(function (doc) {
              var d = doc.data();
              dnMap[doc.id] = d.drawMonthYearId;
            });
            var drawNumMap = {};
            self.draws.forEach(function (d) { drawNumMap[d.id] = d.drawNumber; });

            self.wins = [];
            results[1].forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              d.wonDrawNumberDisplay = d.wonDrawNumber || drawNumMap[dnMap[d.wonDrawNumbersId]] || d.wonBondDbId || '—';
              self.wins.push(d);
            });
            self.wins.sort(function (a, b) { return (b.wonMatchDate || '').localeCompare(a.wonMatchDate || ''); });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      onDrawSelect: function () {
        var self = this;
        self.drawBonds = [];
        self.selectedDrawDetail = null;
        self.drawTableState = { page: 1, search: '', perPage: 10, statusFilter: 'all' };
        self.showDrawDetail = false;
        self.drawPendingCount = 0;
        if (!self.selectedMatchDrawId) return;

        var drawObj = self.draws.find(function (d) { return d.id === self.selectedMatchDrawId; });
        if (!drawObj) return;
        self.selectedDrawDetail = drawObj;

        var userId = self.currentUser.id;
        var drawId = self.selectedMatchDrawId;

        var bondsPromise = db.collection(CURL.userBonds)
          .where('bondUserId', '==', userId).where('bondIsActive', '==', 1).get();
        var historyPromise = db.collection(CURL.drawBondMatchingHistory)
          .where('historyDrawMonthYearId', '==', drawId).get();

        Promise.all([bondsPromise, historyPromise])
          .then(function (results) {
            var bonds = [];
            results[0].forEach(function (doc) {
              var b = doc.data();
              b.id = doc.id;
              bonds.push(b);
            });
            bonds.sort(function (a, b) { return (a.bondDbId || '').localeCompare(b.bondDbId || ''); });

            var historySet = {};
            results[1].forEach(function (doc) { historySet[doc.data().historyUserBondsId] = true; });

            self.drawBonds = bonds.map(function (b) {
              b.drawDone = !!historySet[b.id];
              return b;
            });
            self.drawPendingCount = self.drawBonds.filter(function (b) { return !b.drawDone; }).length;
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

            var selectedDrawObj = self.draws.find(function (d) { return d.id === self.selectedMatchDrawId; });
            var drawNumber = selectedDrawObj ? selectedDrawObj.drawNumber : '';

            var now = new Date();
            var hh = now.getHours(), ampm = hh >= 12 ? 'PM' : 'AM';
            hh = hh % 12 || 12;
            var fullTs = ('0'+now.getDate()).slice(-2) + '-' + ('0'+(now.getMonth()+1)).slice(-2) + '-' + now.getFullYear() + ' ' + hh + ':' + ('0'+now.getMinutes()).slice(-2) + ' ' + ampm;

            var drawLookup = {};
            drawNumbers.forEach(function (d) { drawLookup[d.drawSerialNumber] = d; });

            var winsData = [];
            var batch = db.batch();

            unmatchedBonds.forEach(function (bond) {
              var matchedDraw = drawLookup[bond.bondSerialNumber];
              if (matchedDraw) {
                winsData.push({
                  wonBondDbId: bond.bondDbId, wonDrawNumber: drawNumber,
                  wonSerialNumber: bond.bondSerialNumber,
                  wonSerialNumberSequence: bond.bondSerialNumberSequence,
                  wonPrizeTier: matchedDraw.drawPrizeTier, wonPrizeAmount: matchedDraw.drawAmount
                });

                var wonRef = db.collection(CURL.bondWonDetails).doc();
                batch.set(wonRef, {
                  wonUserId: userId, wonBondId: bond.id, wonBondDbId: bond.bondDbId,
                  wonDrawNumber: drawNumber,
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
                historyDate: getToday(), historyInsertDate: fullTs, historyInsertBy: userId
              });
            });

            return batch.commit().then(function () { return winsData; });
          })
          .then(function (winsData) {
            hideSpinner();
            self.matchBusy = false;
            self.matchResults = winsData || [];
            self.matchTotal = (winsData || []).reduce(function (sum, w) { return sum + Number(w.wonPrizeAmount); }, 0);

            // Refresh draw detail table
            self.onDrawSelect();

            return Promise.all([
              db.collection(CURL.bondWonDetails).where('wonUserId', '==', userId).get(),
              db.collection(CURL.drawNumbers).get()
            ]);
          })
          .then(function (results) {
            var dnMap = {};
            results[1].forEach(function (doc) {
              var d = doc.data();
              dnMap[doc.id] = d.drawMonthYearId;
            });
            var drawNumMap = {};
            self.draws.forEach(function (d) { drawNumMap[d.id] = d.drawNumber; });

            self.wins = [];
            results[0].forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              d.wonDrawNumberDisplay = d.wonDrawNumber || drawNumMap[dnMap[d.wonDrawNumbersId]] || d.wonBondDbId || '—';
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
      exportToExcel: function (tableId, fileName) {
        var ws = XLSX.utils.table_to_sheet(document.getElementById(tableId));
        var wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
        XLSX.writeFile(wb, fileName + '.xlsx');
      },
      encashWin: function (win) {
        var self = this;
        Swal.fire({
          title: LABELS.general.match.confirmEncash,
          html: '<p style="color:red;font-weight:bold;margin:4px 0;">টাকা: ' + formatNumber(win.wonPrizeAmount) + '</p>'
            + '<p style="color:red;font-weight:bold;margin:4px 0;">বন্ড নম্বর: ' + win.wonSerialNumber + '</p>'
            + '<p style="color:red;font-weight:bold;margin:4px 0;">প্রাইজ: ' + win.wonPrizeTier + '</p>',
          icon: 'question',
          showCancelButton: true,
          confirmButtonText: 'হ্যাঁ',
          cancelButtonText: 'না'
        }).then(function (result) {
          if (!result.isConfirmed) return;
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
              return Promise.all([
                db.collection(CURL.bondWonDetails).where('wonUserId', '==', self.currentUser.id).get(),
                db.collection(CURL.drawNumbers).get()
              ]);
            })
            .then(function (results) {
              var dnMap = {};
              results[1].forEach(function (doc) {
                var d = doc.data();
                dnMap[doc.id] = d.drawMonthYearId;
              });
              var drawNumMap = {};
              self.draws.forEach(function (d) { drawNumMap[d.id] = d.drawNumber; });

              self.wins = [];
              results[0].forEach(function (doc) {
                var d = doc.data();
                d.id = doc.id;
                d.wonDrawNumberDisplay = d.wonDrawNumber || drawNumMap[dnMap[d.wonDrawNumbersId]] || d.wonBondDbId || '—';
                self.wins.push(d);
              });
              self.wins.sort(function (a, b) { return (b.wonMatchDate || '').localeCompare(a.wonMatchDate || ''); });
              Swal.fire({ icon: 'success', title: LABELS.general.match.successEncash, confirmButtonText: 'OK' });
            })
            .catch(function (err) { alert('Error: ' + err.message); });
        });
      }
    }
  });
});
