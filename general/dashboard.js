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
        infoModalBody: '',
        chartReady: false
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
          wins: { title: 'বিজয়ী বন্ড', body: 'আপনার <strong>বিজয়ী</strong> বন্ডের মোট সংখ্যা। এই বন্ডগুলো পুরস্কার জিতেছে।<br><br>ফলাফল যাচাই করতে কার্ডে ক্লিক করুন।' },
          chart: { title: 'ড্র অংশগ্রহণ ও ফলাফল', body: 'এই চার্টে প্রতিটি ড্রতে আপনার বন্ডের অবস্থা দেখানো হয়েছে:<br><br><span style="color:#fd7e14;font-weight:700;">■</span> <strong>পেন্ডিং:</strong> যাচাই বাকি আছে<br><span style="color:#28a745;font-weight:700;">■</span> <strong>যাচাইকৃত:</strong> যাচাই করা হয়েছে, জয়ী হয়নি<br><span style="color:#6f42c1;font-weight:700;">■</span> <strong>বিজয়ী:</strong> পুরস্কার জিতেছে' }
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

        var allBondsPromise = db.collection(CURL.userBonds)
          .where('bondUserId', '==', userId).get();
        var drawPromise = db.collection(CURL.drawMonthYear).get();
        var historyPromise = db.collection(CURL.drawBondMatchingHistory).get();
        var drawNumbersPromise = db.collection(CURL.drawNumbers).get();

        withLoading(Promise.all([allBondsPromise, drawPromise, historyPromise, drawNumbersPromise]), LABELS.general.dashboard.loading)
          .then(function (results) {
            var allBondsSnap = results[0];
            var drawsSnap = results[1];
            var historySnap = results[2];
            var drawNumbersSnap = results[3];

            var activeBonds = [];
            var rejectedCount = 0;
            var totalWins = 0;
            allBondsSnap.forEach(function (doc) {
              var d = doc.data();
              if (d.bondIsActive == 1) {
                activeBonds.push(doc.id);
              } else if (d.bondRejectReason) {
                rejectedCount++;
              }
              if (d.bondIsGotPrize == 1) totalWins++;
            });
            var totalActiveBonds = activeBonds.length;

            self.dashboard.activeBonds = totalActiveBonds;
            self.dashboard.totalWins = totalWins;

            // Build drawNumberId → drawMonthYearId map
            var drawNumToDrawMap = {};
            drawNumbersSnap.forEach(function (doc) {
              var d = doc.data();
              drawNumToDrawMap[doc.id] = d.drawMonthYearId || '';
            });

            // Build history lookup: drawId → [bondId]
            var drawMatchMap = {};
            historySnap.forEach(function (doc) {
              var h = doc.data();
              var drawId = h.historyDrawMonthYearId;
              var bondId = h.historyUserBondsId;
              if (!drawMatchMap[drawId]) drawMatchMap[drawId] = [];
              drawMatchMap[drawId].push(bondId);
            });

            // Build wins per draw
            var drawWinMap = {};
            allBondsSnap.forEach(function (doc) {
              var d = doc.data();
              if (d.bondIsGotPrize == 1 && d.bondDrawNumbersId) {
                var drawId = drawNumToDrawMap[d.bondDrawNumbersId];
                if (drawId) {
                  if (!drawWinMap[drawId]) drawWinMap[drawId] = 0;
                  drawWinMap[drawId]++;
                }
              }
            });

            // Sort draws by publish date ascending (dd-mm-yyyy)
            var sortedDraws = [];
            drawsSnap.forEach(function (dDoc) { sortedDraws.push(dDoc); });
            sortedDraws.sort(function (a, b) {
              var da = a.data().drawPublishDate || '';
              var db2 = b.data().drawPublishDate || '';
              var pa = da.split('-'); var pb = db2.split('-');
              var dateA = new Date(pa[2], pa[1] - 1, pa[0]);
              var dateB = new Date(pb[2], pb[1] - 1, pb[0]);
              return dateA - dateB;
            });

            // Build chart data
            var chartLabels = [];
            var chartInactive = [];
            var chartPending = [];
            var chartMatched = [];
            var chartWon = [];
            var pendingDrawCount = 0;

            sortedDraws.forEach(function (dDoc) {
              var drawId = dDoc.id;
              var drawData = dDoc.data();
              if (drawData.drawIsValid == 0) return;
              var matchedIds = drawMatchMap[drawId] || [];
              var matchedCount = 0;
              matchedIds.forEach(function (bid) {
                if (activeBonds.indexOf(bid) >= 0) matchedCount++;
              });
              var wonCount = drawWinMap[drawId] || 0;
              var pendingCount = totalActiveBonds - matchedCount;

              if (matchedCount < totalActiveBonds) pendingDrawCount++;

              chartLabels.push(drawData.drawNumber || drawId);
              chartInactive.push(rejectedCount);
              chartPending.push(Math.max(0, pendingCount));
              chartMatched.push(matchedCount);
              chartWon.push(wonCount);
            });

            self.dashboard.pendingCount = pendingDrawCount;

            self.chartReady = true;
            self.$nextTick(function () {
              renderDrawChart('drawChart', {
                labels: chartLabels,
                inactive: chartInactive,
                pending: chartPending,
                matched: chartMatched,
                won: chartWon
              });
            });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      }
    }
  });
});
