// =======================================================
// Admin Draw Numbers List — Vue.js 2
// =======================================================

pageReady(function () {
  var drawNumbersList = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.admin.drawNumbers,
        draws: [],
        tableState: { page: 1, search: '', perPage: 10 }
      };
    },
    mounted: function () {
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      this.loadDraws();
    },
    methods: {
      loadDraws: function () {
        var self = this;
        withLoading(db.collection(CURL.drawMonthYear).get(), 'ড্র লোড হচ্ছে...')
          .then(function (snapshot) {
            self.draws = [];
            var promises = [];
            snapshot.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              d.drawNumberCount = 0;
              self.draws.push(d);
              promises.push(
                db.collection(CURL.drawNumbers).where('drawMonthYearId', '==', doc.id).get()
                  .then(function (ns) { d.drawNumberCount = ns.size; })
              );
            });
            return Promise.all(promises);
          })
          .then(function () {
            self.draws.sort(function (a, b) {
              var pa = (a.drawPublishDate || '').split('-');
              var pb = (b.drawPublishDate || '').split('-');
              var dateA = new Date(pa[2], pa[1] - 1, pa[0]);
              var dateB = new Date(pb[2], pb[1] - 1, pb[0]);
              return dateB - dateA;
            });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      addNumbers: function (draw) {
        window.location.href = 'draw-numbers.html?drawId=' + draw.id;
      },
      viewNumbers: function (draw) {
        window.location.href = 'draw-numbers-view.html?drawId=' + draw.id;
      }
    }
  });
});
