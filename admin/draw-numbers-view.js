// =======================================================
// Admin Draw Numbers View — Vue.js 2
// =======================================================

pageReady(function () {
  var drawNumbersView = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.admin.viewNumbers,
        selectedDraw: {},
        numbers: [],
        tableState: { page: 1, search: '', perPage: 25 }
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      var drawId = getQueryParam('drawId');
      if (drawId) {
        withLoading(
          Promise.all([
            db.collection(CURL.drawMonthYear).doc(drawId).get(),
            db.collection(CURL.drawNumbers).where('drawMonthYearId', '==', drawId).get()
          ]), 'নম্বর লোড হচ্ছে...'
        ).then(function (results) {
          if (results[0].exists) {
            var d = results[0].data();
            d.id = results[0].id;
            self.selectedDraw = d;
          }
          self.numbers = [];
          results[1].forEach(function (doc) {
            var n = doc.data();
            n.id = doc.id;
            self.numbers.push(n);
          });
        }).catch(function (err) { alert('Error: ' + err.message); });
      }
    },
    methods: {
      goToAddNumbers: function () {
        window.location.href = 'draw-numbers.html?drawId=' + this.selectedDraw.id;
      }
    }
  });
});
