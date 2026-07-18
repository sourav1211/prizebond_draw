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
          bondOwnerName: '', userBondBeneficiaryId: ''
        },
        bondBusy: false,
        bondFormAutoDbId: '—',
        bondSeriesFirstList: [],
        bondSeriesSecondList: [],
        bondLocationsList: [],
        beneficiaryOptions: [],
        bengaliMonths: bengaliMonths,
        bengaliDays: bengaliDays,
        bengaliYears: bengaliYears,
        rejectFormBond: null,
        rejectFormReason: '',
        bondDetail: null,
        showBankDropdown: false,
        bankSearch: ''
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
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
      self.loadBeneficiaries();
      document.addEventListener('click', self.handleOutsideClick);
    },
    beforeDestroy: function () {
      document.removeEventListener('click', this.handleOutsideClick);
    },
    watch: {
      'bondForm.bondSerialNumber': function (val) {
        this.bondForm.bondSerialNumber = val.replace(/\D/g, '');
      }
    },
    computed: {
      filteredBanks: function () {
        var q = (this.bankSearch || '').toLowerCase();
        return BANGLADESH_BANKS.filter(function (b) { return b.toLowerCase().indexOf(q) >= 0; });
      }
    },
    methods: {
      toggleBankDropdown: function () {
        this.showBankDropdown = !this.showBankDropdown;
        if (this.showBankDropdown) this.bankSearch = '';
      },
      selectBank: function (bank) {
        this.bondForm.bondLabelBankName = bank;
        this.showBankDropdown = false;
        this.bankSearch = '';
      },
      handleOutsideClick: function (e) {
        var el = this.$refs.bankDropdown;
        if (el && !el.contains(e.target)) this.showBankDropdown = false;
      },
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
      loadBeneficiaries: function () {
        var self = this;
        db.collection(CURL.userBondBeneficiary)
          .where('userId', '==', self.currentUser.id)
          .get()
          .then(function (snapshot) {
            self.beneficiaryOptions = [];
            snapshot.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.beneficiaryOptions.push(d);
            });
          })
          .catch(function (err) { console.error(err); });
      },
      showAddModal: function () {
        var userName = this.currentUser.userFullName || this.currentUser.userName;
        var match = this.beneficiaryOptions.find(function (b) { return b.beneficiaryName === userName; });
        this.bondForm = {
          isEdit: false, id: '',
          bondSerialNumber: '', bondSeriesFirst: '', bondSeriesSecond: '',
          bondLabelDay: '', bondLabelMonth: '', bondLabelYear: '',
          bondLabelBankName: '', bondLabelBankLocation: '',
          bondOwnerName: '', userBondBeneficiaryId: match ? match.id : ''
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
        if (!self.bondForm.bondSerialNumber || !self.bondForm.bondSeriesFirst || !self.bondForm.bondSeriesSecond) {
          // alert(self.labels.fillAll);
          Swal.fire({ icon: 'warning', title: self.labels.fillAll, confirmButtonText: 'OK' }); return;
        }
        self.bondBusy = true;
        // Check duplicate serial number
        var dupQuery = db.collection(CURL.userBonds)
          .where('bondUserId', '==', self.currentUser.id)
          .where('bondSerialNumber', '==', self.bondForm.bondSerialNumber)
          .get();
        dupQuery.then(function (dupSnap) {
          var isDup = false;
          dupSnap.forEach(function (doc) {
            if (!self.bondForm.isEdit || doc.id !== self.bondForm.id) isDup = true;
          });
          if (isDup) {
            self.bondBusy = false;
            Swal.fire({ icon: 'warning', title: self.labels.duplicateSerial, confirmButtonText: 'OK' });
            // alert(self.labels.duplicateSerial);
            return;
          }
          // continue saving
          self._doSaveBond();
        }).catch(function (err) {
          self.bondBusy = false;
          alert('Error: ' + err.message);
        });
      },
      _doSaveBond: function () {
        var self = this;
        var dateStr = self.bondForm.bondLabelDay + ' ' + self.bondForm.bondLabelMonth + ' ' + self.bondForm.bondLabelYear;
        var combinedSeries = (self.bondForm.bondSeriesFirst + ' ' + self.bondForm.bondSeriesSecond).trim();
        // Look up beneficiary name
        var selectedBeneficiary = self.beneficiaryOptions.find(function (b) { return b.id === self.bondForm.userBondBeneficiaryId; });
        var ownerName = selectedBeneficiary ? selectedBeneficiary.beneficiaryName : (self.bondForm.isEdit ? self.bondForm.bondOwnerName : (self.currentUser.userFullName || self.currentUser.userName));
        var data = {
          bondSerialNumber: self.bondForm.bondSerialNumber, bondSerialNumberSequence: combinedSeries,
          bondLabelDay: self.bondForm.bondLabelDay, bondLabelMonth: self.bondForm.bondLabelMonth,
          bondLabelYear: self.bondForm.bondLabelYear, bondLabelDate: dateStr,
          bondLabelBankName: self.bondForm.bondLabelBankName, bondLabelBankLocation: self.bondForm.bondLabelBankLocation,
          bondOwnerName: ownerName,
          userBondBeneficiaryId: self.bondForm.userBondBeneficiaryId || '',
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
          var now = new Date();
          var h = now.getHours(), ampm = h >= 12 ? 'PM' : 'AM';
          h = h % 12 || 12;
          var dt = ('0'+now.getDate()).slice(-2) + '-' + ('0'+(now.getMonth()+1)).slice(-2) + '-' + now.getFullYear() + ' ' + h + ':' + ('0'+now.getMinutes()).slice(-2) + ' ' + ampm;
          data.bondInsertDate = dt; data.bondInsertBy = self.currentUser.id;

          withLoading(db.collection(CURL.userBonds).add(data))
            .then(function () {
              self.bondBusy = false; closeModal('bondModal'); self.loadBonds();
              var isDbIdValid = self.bondFormAutoDbId && self.bondFormAutoDbId !== '—';
              var swalHtml = isDbIdValid
                ? 'বন্ড Db ID: <br><strong style="font-size:1.8em;">' + self.bondFormAutoDbId + '</strong>'
                : 'বন্ড নম্বর: <br><strong style="font-size:1.8em;">' + self.bondForm.bondSerialNumber + '</strong>';
              Swal.fire({
                icon: 'success', title: self.labels.saved,
                html: swalHtml,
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
          bondLabelBankLocation: bond.bondLabelBankLocation,
          bondOwnerName: bond.bondOwnerName || '',
          userBondBeneficiaryId: bond.userBondBeneficiaryId || ''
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
