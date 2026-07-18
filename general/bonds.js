// =======================================================
// User Bonds — Vue.js 2
// =======================================================

pageReady(function () {
  var userBonds = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.general.bonds,
        currentUser: getSession() || {},
        bonds: [],
        tableState: { page: 1, search: '', perPage: 10 },
        bondForm: {
          isEdit: false, id: '',
          bondSerialNumber: '', bondSeriesFirst: '', bondSeriesSecond: '',
          bondLabelDay: '', bondLabelMonth: '', bondLabelYear: '',
          bondLabelBankName: '', bondLabelBankLocation: '',
          bondOwnerName: ''
        },
        bondBusy: false,
        bondFormAutoDbId: '—',
        bondSeriesFirstList: [],
        bondSeriesSecondList: [],
        bondLocationsList: [],
        bengaliMonths: bengaliMonths,
        bengaliDays: bengaliDays,
        bengaliYears: bengaliYears,
        rejectFormBond: null,
        rejectFormReason: '',
        bondDetail: null
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      self.bondForm.bondOwnerName = self.currentUser.userName;
      // Load reference data
      loadBondSeries(self, function (firstList, secondList) {
        self.bondSeriesFirstList = firstList;
        self.bondSeriesSecondList = secondList;
      });
      var self2 = this;
      db.collection(CURL.bondLabelLocation).orderBy('locationName').get()
        .then(function (snap) {
          self2.bondLocationsList = [];
          snap.forEach(function (doc) { self2.bondLocationsList.push(doc.data().locationName); });
        })
        .catch(function () {});
      self.loadBonds();
    },
    methods: {
      loadBonds: function () {
        var self = this;
        withLoading(db.collection(CURL.userBonds)
          .where('bondUserId', '==', self.currentUser.id).get(), 'বন্ড লোড হচ্ছে...')
          .then(function (snapshot) {
            self.bonds = [];
            snapshot.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.bonds.push(d);
            });
            self.bonds.sort(function (a, b) { return (a.bondDbId || '').localeCompare(b.bondDbId || ''); });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      showAddModal: function () {
        this.bondForm = {
          isEdit: false, id: '',
          bondSerialNumber: '', bondSeriesFirst: '', bondSeriesSecond: '',
          bondLabelDay: '', bondLabelMonth: '', bondLabelYear: '',
          bondLabelBankName: '', bondLabelBankLocation: '',
          bondOwnerName: this.currentUser.userName
        };
        this.bondFormAutoDbId = '—';
        var el = document.getElementById('bondModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      onLocationChange: function () {
        var self = this;
        var loc = (self.bondForm.bondLabelBankLocation || '').trim();
        if (!loc) { self.bondFormAutoDbId = '—'; return; }
        var prefix = loc.substring(0, 3).toUpperCase();
        db.collection(CURL.userBonds)
          .where('bondDbId', '>=', prefix + '00000')
          .where('bondDbId', '<=', prefix + '99999')
          .orderBy('bondDbId', 'desc')
          .limit(1)
          .get()
          .then(function (snap) {
            if (snap.empty) {
              self.bondFormAutoDbId = prefix + '00001';
            } else {
              var last = snap.docs[0].data().bondDbId;
              var num = parseInt(last.substring(3)) + 1;
              self.bondFormAutoDbId = prefix + padNum(num, 5);
            }
          })
          .catch(function () { self.bondFormAutoDbId = prefix + '00001'; });
      },
      saveBond: function () {
        var self = this;
        if (!self.bondForm.bondSerialNumber || !self.bondForm.bondLabelDay || !self.bondForm.bondLabelMonth || !self.bondForm.bondLabelYear || !self.bondForm.bondLabelBankLocation) {
          alert(self.labels.fillAll); return;
        }
        self.bondBusy = true;
        var dateStr = self.bondForm.bondLabelDay + ' ' + self.bondForm.bondLabelMonth + ' ' + self.bondForm.bondLabelYear;
        var combinedSeries = (self.bondForm.bondSeriesFirst + ' ' + self.bondForm.bondSeriesSecond).trim();
        var data = {
          bondSerialNumber: self.bondForm.bondSerialNumber, bondSerialNumberSequence: combinedSeries,
          bondLabelDay: self.bondForm.bondLabelDay, bondLabelMonth: self.bondForm.bondLabelMonth,
          bondLabelYear: self.bondForm.bondLabelYear, bondLabelDate: dateStr,
          bondLabelBankName: self.bondForm.bondLabelBankName, bondLabelBankLocation: self.bondForm.bondLabelBankLocation,
          bondOwnerName: self.bondForm.bondOwnerName || self.currentUser.userName,
          bondUpdateDate: getToday(), bondUpdateBy: self.currentUser.id
        };

        if (self.bondForm.isEdit) {
          withLoading(db.collection(CURL.userBonds).doc(self.bondForm.id).update(data))
            .then(function () {
              self.bondBusy = false; closeModal('bondModal'); self.loadBonds();
              Swal.fire({ icon: 'success', title: self.labels.updated, confirmButtonText: 'OK' });
            })
            .catch(function (err) { self.bondBusy = false; alert('Error: ' + err.message); });
        } else {
          data.bondUserId = self.currentUser.id;
          data.bondDbId = self.bondFormAutoDbId;
          data.bondOwnerEmail = self.currentUser.userEmail || '';
          data.bondIsActive = 1; data.bondIsGotPrize = 0; data.bondDrawNumbersId = '';
          data.bondIsEncashThePrize = 0; data.bondCashEncashDate = '';
          data.bondInsertDate = getToday(); data.bondInsertBy = self.currentUser.id;

          withLoading(db.collection(CURL.userBonds).add(data))
            .then(function () {
              self.bondBusy = false; closeModal('bondModal'); self.loadBonds();
              Swal.fire({
                icon: 'success', title: self.labels.saved,
                html: 'বন্ড Db ID: <br><strong style="font-size:1.8em;">' + self.bondFormAutoDbId + '</strong>',
                confirmButtonText: 'OK', allowOutsideClick: false, allowEscapeKey: false
              });
            })
            .catch(function (err) { self.bondBusy = false; alert('Error: ' + err.message); });
        }
      },
      editBond: function (bond) {
        var parts = (bond.bondSerialNumberSequence || '').split(' ');
        this.bondForm = {
          isEdit: true, id: bond.id, bondSerialNumber: bond.bondSerialNumber,
          bondSeriesFirst: parts[0] || '', bondSeriesSecond: parts[1] || '',
          bondLabelDay: bond.bondLabelDay, bondLabelMonth: bond.bondLabelMonth,
          bondLabelYear: bond.bondLabelYear, bondLabelBankName: bond.bondLabelBankName,
          bondLabelBankLocation: bond.bondLabelBankLocation, bondOwnerName: bond.bondOwnerName || ''
        };
        this.bondFormAutoDbId = bond.bondDbId;
        var el = document.getElementById('bondModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      deleteBond: function (bond) {
        if (!confirm(this.labels.confirmDelete + ' ' + bond.bondDbId)) return;
        var self = this;
        withLoading(db.collection(CURL.userBonds).doc(bond.id).delete())
          .then(function () { self.loadBonds(); })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      showDetail: function (bond) {
        this.bondDetail = bond;
        var el = document.getElementById('bondDetailModal');
        if (el) { var modal = new bootstrap.Modal(el); modal.show(); }
      },
      showRejectModal: function (bond) {
        this.rejectFormBond = bond;
        this.rejectFormReason = '';
        var el = document.getElementById('rejectModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      confirmReject: function () {
        var self = this;
        if (!self.rejectFormReason.trim()) { alert('রিজেক্টের কারণ লিখুন'); return; }
        withLoading(db.collection(CURL.userBonds).doc(self.rejectFormBond.id).update({
          bondIsActive: 0, bondRejectReason: self.rejectFormReason.trim(),
          bondUpdateDate: getToday(), bondUpdateBy: self.currentUser.id
        }))
          .then(function () {
            closeModal('rejectModal');
            self.loadBonds();
            Swal.fire({ icon: 'success', title: self.labels.successReject, confirmButtonText: 'OK' });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      }
    }
  });
});
