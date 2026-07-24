pageReady(function () {
  var drawNumbersView = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.admin.viewNumbers,
        selectedDraw: {},
        numbers: [],
        tableState: { page: 1, search: '', perPage: 25 },
        editForm: { drawSerialNumber: '', drawSerialNumberSeries: '', drawPrizeTier: '', drawAmount: 0 },
        editId: null,
        editBusy: false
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
          self.numbers.sort(function (a, b) { return (Number(b.drawAmount) || 0) - (Number(a.drawAmount) || 0); });
        }).catch(function (err) { alert('Error: ' + err.message); });
      }
    },
    methods: {
      goToAddNumbers: function () {
        window.location.href = 'draw-numbers.html?drawId=' + this.selectedDraw.id;
      },
      editNumber: function (item) {
        this.editForm = {
          drawSerialNumber: item.drawSerialNumber || '',
          drawSerialNumberSeries: item.drawSerialNumberSeries || '',
          drawPrizeTier: item.drawPrizeTier || '',
          drawAmount: item.drawAmount || 0
        };
        this.editId = item.id;
        var el = document.getElementById('editNumberModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      saveEditNumber: function () {
        var self = this;
        if (!self.editForm.drawSerialNumber) { alert('সিরিয়াল নম্বর প্রয়োজন'); return; }
        self.editBusy = true;
        var user = getSession();
        var now = new Date();
        var h = now.getHours(), ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        var dateStr = ('0'+now.getDate()).slice(-2) + '-' + ('0'+(now.getMonth()+1)).slice(-2) + '-' + now.getFullYear() + ' ' + h + ':' + ('0'+now.getMinutes()).slice(-2) + ' ' + ampm;
        withLoading(db.collection(CURL.drawNumbers).doc(self.editId).update({
          drawSerialNumber: self.editForm.drawSerialNumber,
          drawSerialNumberSeries: self.editForm.drawSerialNumberSeries || '',
          drawPrizeTier: self.editForm.drawPrizeTier,
          drawAmount: Number(self.editForm.drawAmount) || 0,
          drawUpdateDate: dateStr,
          drawUpdateBy: user ? (user.userFullName || user.userName) : ''
        }), 'আপডেট হচ্ছে...')
          .then(function () {
            self.editBusy = false;
            closeModal('editNumberModal');
            // Update local array
            var found = self.numbers.find(function (n) { return n.id === self.editId; });
            if (found) {
              found.drawSerialNumber = self.editForm.drawSerialNumber;
              found.drawSerialNumberSeries = self.editForm.drawSerialNumberSeries || '';
              found.drawPrizeTier = self.editForm.drawPrizeTier;
              found.drawAmount = Number(self.editForm.drawAmount) || 0;
            }
            Swal.fire({ icon: 'success', title: 'আপডেট করা হয়েছে', confirmButtonText: 'OK' });
          })
          .catch(function (err) { self.editBusy = false; alert('Error: ' + err.message); });
      },
      deleteNumber: function (item) {
        var self = this;
        Swal.fire({
          icon: 'warning', title: 'এই নম্বর ডিলিট করবেন? ' + item.drawSerialNumber + '?',
          showCancelButton: true, confirmButtonColor: '#dc3545', confirmButtonText: 'OK',
          cancelButtonText: LABELS.default.cancel
        }).then(function (result) {
          if (result.isConfirmed) {
            withLoading(db.collection(CURL.drawNumbers).doc(item.id).delete(), 'ডিলিট হচ্ছে...')
              .then(function () {
                self.numbers = self.numbers.filter(function (n) { return n.id !== item.id; });
                Swal.fire({ icon: 'success', title: 'ডিলিট করা হয়েছে', confirmButtonText: 'OK' });
              })
              .catch(function (err) { alert('Error: ' + err.message); });
          }
        });
      }
    }
  });
});
