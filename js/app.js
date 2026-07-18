// =======================================================
// Prize Bond Match System — Vue.js 2 Application
// =======================================================

var app = new Vue({
  el: '#app',

  data: {
    // App State
    currentScreen: 'login',
    firebaseInitError: firebaseInitError || null,
    sidebarOpen: false,
    menuExpanded: { draw: true },
    loading: false,
    loadingMessage: 'লোড হচ্ছে...',
    loginBusy: false,
    loginError: '',
    loginForm: { userName: '', password: '' },

    // Current User
    currentUser: null,

    // Admin Data
    users: [],
    adminDashboard: { totalUsers: 0, totalDraws: 0 },
    drawMonthYearList: [],
    selectedDraw: null,
    previewNumbers: [],
    pdfFile: null,
    pdfParsing: false,
    confirmBusy: false,
    viewDrawNumbersList: [],

    // User Data
    userBonds: [],
    userDashboard: { activeBonds: 0, pendingCount: 0, totalWins: 0 },
    userWins: [],
    selectedMatchDrawId: '',
    matchBusy: false,
    matchResults: [],
    matchTotal: 0,

    // Pending Drilldown
    pendingDraws: [],
    pendingDetailDraw: null,
    pendingDetailBonds: [],

    // User Form (Modal)
    userForm: { isEdit: false, id: '', userName: '', userEmail: '', userPassword: '', userIsAdmin: 0 },
    userBusy: false,

    // Draw Form (Modal)
    drawForm: { isEdit: false, id: '', drawNumber: '', drawMonth: '', drawYear: '', drawPublishDate: '', drawExpireDate: '' },
    drawBusy: false,

    // Bond Form (Modal)
    bondForm: {
      isEdit: false, id: '',
      bondSerialNumber: '', bondSeriesFirst: '', bondSeriesSecond: '',
      bondLabelDay: '', bondLabelMonth: '', bondLabelYear: '',
      bondLabelBankName: '', bondLabelBankLocation: '',
      bondOwnerName: ''
    },
    bondBusy: false,
    bondFormAutoDbId: '—',

    // Bond Series & Location Data
    bondSeriesFirstList: [],
    bondSeriesSecondList: [],
    bondLocationsList: [],

    // Table Pagination State
    tableState: {
      users: { page: 1, search: '', perPage: 10 },
      draws: { page: 1, search: '', perPage: 10 },
      drawsList: { page: 1, search: '', perPage: 10 },
      viewNumbers: { page: 1, search: '', perPage: 25 },
      bonds: { page: 1, search: '', perPage: 10 },
      wins: { page: 1, search: '', perPage: 10 },
      pendingDraws: { page: 1, search: '', perPage: 10 },
      pendingDetails: { page: 1, search: '', perPage: 10 }
    },

    // Draw Numbers Tab & Manual Input
    drawNumbersTab: 'pdf',
    manualDrawNumber: '',
    manualPrizeTier: '',
    manualAmount: '',

    // Reject Bond
    rejectFormBond: null,
    rejectFormReason: '',

    // Bond Detail
    bondDetail: null,

    // Bengali Data
    bengaliDays: [],
    bengaliMonths: ['জানুয়ারী','ফেব্রুয়ারী','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'],
    bengaliYearStart: 1990,
    bengaliYears: []
  },

  computed: {
    currentBengaliYear: function () {
      return this.toBengaliNum(new Date().getFullYear());
    },
    yearOptions: function () {
      var years = [];
      var current = new Date().getFullYear();
      for (var y = current; y >= 1990; y--) {
        years.push(this.toBengaliNum(y));
      }
      return years;
    }
  },

  mounted: function () {
    // Hide the pre-Vue loading indicator
    var el = document.getElementById('pre-app-loading');
    if (el) el.style.display = 'none';

    // Populate bengaliDays (1-31)
    var days = [];
    for (var i = 1; i <= 31; i++) {
      days.push(this.toBengaliNum(i));
    }
    this.bengaliDays = days;

    // Populate bengaliYears (1990 to current year, descending)
    var years = [];
    var current = new Date().getFullYear();
    for (var y = current; y >= this.bengaliYearStart; y--) {
      years.push(this.toBengaliNum(y));
    }
    this.bengaliYears = years;

    // Load reference data
    this.loadBondSeries();
    this.loadBondLocations();
    this.capitalizeBondLocations();
  },

  methods: {

    // ===================== UTILITY =====================

    toBengaliNum: function (num) {
      var bengali = { '0':'০','1':'১','2':'২','3':'৩','4':'৪','5':'৫','6':'৬','7':'৭','8':'৮','9':'৯' };
      return String(num).split('').map(function (c) { return bengali[c] || c; }).join('');
    },

    fromBengaliNum: function (str) {
      var english = { '০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9' };
      return String(str).split('').map(function (c) { return english[c] || c; }).join('');
    },

    formatNumber: function (num) {
      return Number(num).toLocaleString('en-IN');
    },

    getToday: function () {
      var d = new Date();
      return this.pad(d.getDate()) + '-' + this.pad(d.getMonth() + 1) + '-' + d.getFullYear();
    },

    getDateInput: function (dateStr) {
      if (!dateStr) return '';
      var parts = dateStr.split('-');
      if (parts.length === 3) return parts[2] + '-' + parts[1] + '-' + parts[0];
      return '';
    },

    fromDateInput: function (input) {
      if (!input) return '';
      var parts = input.split('-');
      if (parts.length === 3) return this.pad(parseInt(parts[2])) + '-' + this.pad(parseInt(parts[1])) + '-' + parts[0];
      return '';
    },

    addYears: function (dateStr, years) {
      if (!dateStr) return '';
      var parts = dateStr.split('-');
      var d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
      d.setFullYear(d.getFullYear() + years);
      return this.pad(d.getDate()) + '-' + this.pad(d.getMonth() + 1) + '-' + d.getFullYear();
    },

    pad: function (n) { return n < 10 ? '0' + n : '' + n; },

    // ===================== TABLE UTILITIES =====================

    filterData: function (data, search, keys) {
      if (!search) return data;
      var q = search.toLowerCase();
      return data.filter(function (item) {
        return keys.some(function (k) {
          var val = item[k];
          return val !== undefined && val !== null && String(val).toLowerCase().indexOf(q) >= 0;
        });
      });
    },

    paginate: function (data, page, perPage) {
      var start = (page - 1) * perPage;
      return data.slice(start, start + perPage);
    },

    getPg: function (data, state, keys) {
      var filtered = this.filterData(data, state.search, keys);
      var totalPages = Math.ceil(filtered.length / state.perPage) || 1;
      if (state.page > totalPages) state.page = totalPages;
      var start = (state.page - 1) * state.perPage;
      return {
        items: filtered.slice(start, start + state.perPage),
        totalItems: filtered.length,
        totalPages: totalPages,
        startIndex: start + 1,
        filtered: filtered
      };
    },

    exportToExcel: function (tableId, filename) {
      var table = document.getElementById(tableId);
      if (!table) return;
      var ws = XLSX.utils.table_to_sheet(table, { raw: true });
      /* Set column widths based on max content length */
      var range = XLSX.utils.decode_range(ws['!ref']);
      var cols = [];
      for (var C = range.s.c; C <= range.e.c; C++) {
        var maxW = 10;
        for (var R = range.s.r; R <= range.e.r; R++) {
          var addr = XLSX.utils.encode_cell({ r: R, c: C });
          var cell = ws[addr];
          if (cell && cell.v !== undefined && cell.v !== null) {
            var len = String(cell.v).length;
            if (len > maxW) maxW = len;
          }
        }
        cols.push({ wch: Math.min(maxW + 3, 60) });
      }
      ws['!cols'] = cols;
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
      XLSX.writeFile(wb, (filename || 'export') + '.xlsx');
    },

    loadBondSeries: function () {
      var self = this;
      db.collection('bondSeries').orderBy('orderBy').get()
        .then(function (snap) {
          var all = [];
          snap.forEach(function (doc) { all.push(doc.data()); });
          if (all.length === 0) {
            self.seedBondSeries();
            return;
          }
          self.bondSeriesFirstList = all.filter(function (s) { return s.isFirst; }).map(function (s) { return s.seriesName; });
          self.bondSeriesSecondList = all.map(function (s) { return s.seriesName; });
        })
        .catch(function () {});
    },

    loadBondLocations: function () {
      var self = this;
      db.collection('bondLabelLocation').orderBy('locationName').get()
        .then(function (snap) {
          self.bondLocationsList = [];
          snap.forEach(function (doc) { self.bondLocationsList.push(doc.data().locationName); });
          // data loaded, no further action needed here
        })
        .catch(function () {});
    },

    seedBondSeries: function () {
      var firstSeries = ['ক','খ','গ','ঘ','ঙ','চ','ছ','জ','ঝ','ঞ','ট','ঠ','ড','ঢ','ণ','ত','থ','দ','ধ','ন','প','ফ','ব','ভ','ম','য','র','ল','শ','ষ','স','হ','ড়','ঢ়','য়','ৎ'];
      var allSeries = ['অ','আ','ই','ঈ','উ','ঊ','ঋ','এ','ঐ','ও','ঔ','ক','খ','গ','ঘ','ঙ','চ','ছ','জ','ঝ','ঞ','ট','ঠ','ড','ঢ','ণ','ত','থ','দ','ধ','ন','প','ফ','ব','ভ','ম','য','র','ল','শ','ষ','স','হ','ড়','ঢ়','য়','ৎ'];
      var orderBy = 0;
      firstSeries.forEach(function (s) {
        orderBy++;
        db.collection('bondSeries').add({ seriesName: s, isFirst: true, orderBy: orderBy });
      });
      allSeries.forEach(function (s) {
        orderBy++;
        db.collection('bondSeries').add({ seriesName: s, isFirst: false, orderBy: orderBy });
      });
      var self = this;
      setTimeout(function () { self.loadBondSeries(); }, 3000);
    },

    capitalizeBondLocations: function () {
      var self = this;
      db.collection('bondLabelLocation').get()
        .then(function (snap) {
          var batch = db.batch();
          snap.forEach(function (doc) {
            var name = doc.data().locationName;
            var capped = name.toUpperCase();
            if (capped !== name) batch.update(doc.ref, { locationName: capped });
          });
          if (snap.size > 0) return batch.commit();
        })
        .then(function () {
          self.loadBondLocations();
        })
        .catch(function () {});
    },

    toggleMenu: function (name) {
      if (this.menuExpanded[name] === undefined) {
        this.$set(this.menuExpanded, name, true);
      } else {
        this.$set(this.menuExpanded, name, !this.menuExpanded[name]);
      }
    },

    // ===================== AUTH =====================

    doLogin: function () {
      var self = this;
      self.loginError = '';
      self.loginBusy = true;
      self.loading = true;
      self.loadingMessage = 'লগইন করা হচ্ছে...';

      if (!db) {
        self.loading = false;
        self.loginBusy = false;
        self.loginError = 'Firebase সংযোগ ব্যর্থ হয়েছে। ইন্টারনেট চেক করুন বা Firebase সেটিংস যাচাই করুন।';
        return;
      }

      db.collection('users')
        .where('userName', '==', self.loginForm.userName)
        .where('userPassword', '==', self.loginForm.password)
        .get()
        .then(function (snapshot) {
          self.loading = false;
          self.loginBusy = false;
          if (snapshot.empty) {
            self.loginError = 'ভুল ব্যবহারকারীর নাম অথবা পাসওয়ার্ড';
            return;
          }
          var doc = snapshot.docs[0];
          var data = doc.data();
          data.id = doc.id;
          self.currentUser = data;
          self.loginForm.userName = '';
          self.loginForm.password = '';
          self.goToDashboard();
        })
        .catch(function (err) {
          self.loading = false;
          self.loginBusy = false;
          self.loginError = 'লগইন ব্যর্থ: ' + err.message;
        });
    },

    doLogout: function () {
      this.currentUser = null;
      this.currentScreen = 'login';
      this.loginError = '';
      this.clearAllData();
    },

    clearAllData: function () {
      this.users = [];
      this.drawMonthYearList = [];
      this.userBonds = [];
      this.userWins = [];
      this.adminDashboard = { totalUsers: 0, totalDraws: 0 };
      this.userDashboard = { activeBonds: 0, pendingCount: 0, totalWins: 0 };
    },

    goToDashboard: function () {
      if (this.currentUser.userIsAdmin) {
        this.loadAdminDashboard();
      } else {
        this.loadUserDashboard();
      }
    },

    // ===================== ADMIN DASHBOARD =====================

    loadAdminDashboard: function () {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'ড্যাশবোর্ড লোড হচ্ছে...';
      self.currentScreen = 'admin-dashboard';

      var userCount = db.collection('users').get();
      var drawCount = db.collection('drawMonthYear').get();

      Promise.all([userCount, drawCount])
        .then(function (results) {
          self.adminDashboard.totalUsers = results[0].size;
          self.adminDashboard.totalDraws = results[1].size;
          self.loading = false;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    // ===================== ADMIN USERS =====================

    loadUsers: function () {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'ইউজার লোড হচ্ছে...';
      self.currentScreen = 'admin-users';

      db.collection('users').orderBy('userName').get()
        .then(function (snapshot) {
          self.users = [];
          snapshot.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            self.users.push(d);
          });
          self.loading = false;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    showAddUserModal: function () {
      this.userForm = { isEdit: false, id: '', userName: '', userEmail: '', userPassword: '', userIsAdmin: 0 };
      var el = document.getElementById('userModal');
      var modal = new bootstrap.Modal(el);
      modal.show();
    },

    editUser: function (user) {
      this.userForm = {
        isEdit: true,
        id: user.id,
        userName: user.userName,
        userEmail: user.userEmail || '',
        userPassword: '',
        userIsAdmin: user.userIsAdmin ? 1 : 0
      };
      var el = document.getElementById('userModal');
      var modal = new bootstrap.Modal(el);
      modal.show();
    },

    saveUser: function () {
      var self = this;
      if (!self.userForm.userName) { alert('ব্যবহারকারীর নাম প্রয়োজন'); return; }
      if (self.userForm.userName.indexOf(' ') >= 0) { alert('ব্যবহারকারীর নামে স্পেস ব্যবহার করা যাবে না'); return; }
      self.userBusy = true;

      if (self.userForm.isEdit) {
        var updateData = {
          userName: self.userForm.userName,
          userEmail: self.userForm.userEmail,
          userIsAdmin: self.userForm.userIsAdmin === 1
        };
        if (self.userForm.userPassword) {
          updateData.userPassword = self.userForm.userPassword;
        }
        db.collection('users').doc(self.userForm.id).update(updateData)
          .then(function () {
            self.userBusy = false;
            closeModal('userModal');
            self.loadUsers();
            Swal.fire({ icon: 'success', title: 'ইউজার এডিট করা হয়েছে', confirmButtonText: 'OK' });
          })
          .catch(function (err) {
            self.userBusy = false;
            alert('Error: ' + err.message);
          });
      } else {
        db.collection('users').add({
          userName: self.userForm.userName,
          userPassword: self.userForm.userPassword,
          userEmail: self.userForm.userEmail || '',
          userIsAdmin: self.userForm.userIsAdmin === 1
        })
          .then(function () {
            self.userBusy = false;
            closeModal('userModal');
            self.loadUsers();
            Swal.fire({ icon: 'success', title: 'ইউজার যোগ করা হয়েছে', confirmButtonText: 'OK' });
          })
          .catch(function (err) {
            self.userBusy = false;
            alert('Error: ' + err.message);
          });
      }
    },

    deleteUser: function (user) {
      if (!confirm('"' + user.userName + '" কে ডিলিট করবেন? নিশ্চিত?')) return;
      var self = this;
      db.collection('users').doc(user.id).delete()
        .then(function () {
          self.loadUsers();
        })
        .catch(function (err) {
          alert('Error: ' + err.message);
        });
    },

    // ===================== ADMIN DRAWS =====================

    loadAdminDraws: function () {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'ড্র লোড হচ্ছে...';
      self.currentScreen = 'admin-draws';

      db.collection('drawMonthYear').get()
        .then(function (snapshot) {
          self.drawMonthYearList = [];
          var promises = [];
          snapshot.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            d.drawNumberCount = 0;
            self.drawMonthYearList.push(d);
            promises.push(
              db.collection('drawNumbers').where('drawMonthYearId', '==', doc.id).get()
                .then(function (ns) { d.drawNumberCount = ns.size; })
            );
          });
          return Promise.all(promises);
        })
        .then(function () {
          self.drawMonthYearList.sort(function (a, b) {
            var yearDiff = (b.drawYear || '0').localeCompare(a.drawYear || '0');
            if (yearDiff !== 0) return yearDiff;
            return (b.drawMonth || '').localeCompare(a.drawMonth || '');
          });
          self.loading = false;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    showAddDrawModal: function () {
      this.drawForm = {
        isEdit: false, id: '',
        drawNumber: '', drawMonth: '', drawYear: '',
        drawPublishDate: '', drawExpireDate: ''
      };
      var el = document.getElementById('drawModal');
      var modal = new bootstrap.Modal(el);
      modal.show();
    },

    editDraw: function (draw) {
      this.drawForm = {
        isEdit: true,
        id: draw.id,
        drawNumber: draw.drawNumber,
        drawMonth: draw.drawMonth,
        drawYear: draw.drawYear,
        drawPublishDate: this.getDateInput(draw.drawPublishDate),
        drawExpireDate: draw.drawExpireDate
      };
      var el = document.getElementById('drawModal');
      var modal = new bootstrap.Modal(el);
      modal.show();
    },

    saveDraw: function () {
      var self = this;
      if (!self.drawForm.drawNumber || !self.drawForm.drawMonth || !self.drawForm.drawYear || !self.drawForm.drawPublishDate) {
        alert('সব ফিল্ড পূরণ করুন');
        return;
      }
      self.drawBusy = true;
      var publishDate = self.fromDateInput(self.drawForm.drawPublishDate);
      var expireDate = self.addYears(publishDate, 2);

      var data = {
        drawNumber: self.drawForm.drawNumber,
        drawMonth: self.drawForm.drawMonth,
        drawYear: self.drawForm.drawYear,
        drawPublishDate: publishDate,
        drawExpireDate: expireDate,
        drawIsValid: 1,
        drawInsertDate: self.getToday(),
        drawUpdateDate: self.getToday(),
        drawInsertBy: self.currentUser.id,
        drawUpdateBy: self.currentUser.id
      };

      if (self.drawForm.isEdit) {
        db.collection('drawMonthYear').doc(self.drawForm.id).update(data)
          .then(function () {
            self.drawBusy = false;
            closeModal('drawModal');
            self.loadAdminDraws();
            Swal.fire({ icon: 'success', title: 'ড্র এডিট করা হয়েছে', confirmButtonText: 'OK' });
          })
          .catch(function (err) {
            self.drawBusy = false;
            alert('Error: ' + err.message);
          });
      } else {
        // Check unique
        db.collection('drawMonthYear')
          .where('drawMonth', '==', self.drawForm.drawMonth)
          .where('drawYear', '==', self.drawForm.drawYear)
          .get()
          .then(function (snap) {
            if (!snap.empty) {
              self.drawBusy = false;
              alert('এই মাস/বছরের জন্য ইতিমধ্যে একটি ড্র আছে!');
              return;
            }
            return db.collection('drawMonthYear').add(data);
          })
          .then(function () {
            self.drawBusy = false;
            closeModal('drawModal');
            self.loadAdminDraws();
            Swal.fire({ icon: 'success', title: 'নতুন ড্র যোগ করা হয়েছে', confirmButtonText: 'OK' });
          })
          .catch(function (err) {
            self.drawBusy = false;
            if (err) alert('Error: ' + err.message);
          });
      }
    },

    deleteDraw: function (draw) {
      if (!confirm('"' + draw.drawNumber + '" ডিলিট করবেন? নিশ্চিত?')) return;
      var self = this;
      db.collection('drawMonthYear').doc(draw.id).delete()
        .then(function () {
          // Also delete associated draw numbers
          return db.collection('drawNumbers').where('drawMonthYearId', '==', draw.id).get();
        })
        .then(function (snap) {
          var batch = db.batch();
          snap.forEach(function (doc) { batch.delete(doc.ref); });
          return batch.commit();
        })
        .then(function () {
          self.loadAdminDraws();
        })
        .catch(function (err) {
          alert('Error: ' + err.message);
        });
    },

    addDrawNumbers: function (draw) {
      this.selectedDraw = draw;
      this.previewNumbers = [];
      this.pdfFile = null;
      this.manualDrawNumber = '';
      this.manualPrizeTier = '';
      this.manualAmount = '';
      this.drawNumbersTab = 'pdf';
      this.currentScreen = 'admin-draw-numbers';
    },

    viewDrawNumbers: function (draw) {
      var self = this;
      self.selectedDraw = draw;
      self.loading = true;
      self.loadingMessage = 'নম্বর লোড হচ্ছে...';
      self.currentScreen = 'admin-draw-numbers-view';
      db.collection('drawNumbers').where('drawMonthYearId', '==', draw.id).get()
        .then(function (snap) {
          self.viewDrawNumbersList = [];
          snap.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            self.viewDrawNumbersList.push(d);
          });
          self.loading = false;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    loadAdminDrawNumbersList: function () {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'ড্র লোড হচ্ছে...';
      self.currentScreen = 'admin-draw-numbers-list';
      db.collection('drawMonthYear').get()
        .then(function (snap) {
          self.drawMonthYearList = [];
          var promises = [];
          snap.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            d.drawNumberCount = 0;
            self.drawMonthYearList.push(d);
            promises.push(
              db.collection('drawNumbers').where('drawMonthYearId', '==', doc.id).get()
                .then(function (ns) { d.drawNumberCount = ns.size; })
            );
          });
          return Promise.all(promises);
        })
        .then(function () {
          self.drawMonthYearList.sort(function (a, b) {
            var yearDiff = (b.drawYear || '0').localeCompare(a.drawYear || '0');
            if (yearDiff !== 0) return yearDiff;
            return (b.drawMonth || '').localeCompare(a.drawMonth || '');
          });
          self.loading = false;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    // ===================== PDF HANDLING =====================

    handlePdfFile: function (e) {
      if (e.target.files.length) {
        this.pdfFile = e.target.files[0];
      }
    },

    handlePdfDrop: function (e) {
      if (e.dataTransfer.files.length) {
        this.pdfFile = e.dataTransfer.files[0];
      }
    },

    parsePdf: function () {
      var self = this;
      if (!self.pdfFile) return;
      self.pdfParsing = true;
      self.loading = true;
      self.loadingMessage = 'PDF পড়া হচ্ছে...';

      var reader = new FileReader();
      reader.onload = function (e) {
        var typedarray = new Uint8Array(e.target.result);
        pdfjsLib.getDocument(typedarray).promise
          .then(function (pdfDoc) {
            var allText = '';
            var pagePromises = [];
            for (var i = 1; i <= pdfDoc.numPages; i++) {
              pagePromises.push(pdfDoc.getPage(i).then(function (page) {
                return page.getTextContent().then(function (textContent) {
                  textContent.items.forEach(function (item) {
                    allText += item.str + ' ';
                  });
                });
              }));
            }
            return Promise.all(pagePromises).then(function () {
              return allText;
            });
          })
          .then(function (text) {
            self.loadingMessage = 'নম্বর এক্সট্রাক্ট করা হচ্ছে...';
            // Convert Bengali digits to English
            var englishText = self.fromBengaliNum(text);
            // Regex: find 6-7 digit sequences + preceding Bengali prefix (2 chars)
            var results = [];
            var prefixPattern = /[\u0980-\u09FF]+/g;
            var digitPattern = /\b(\d{6,7})\b/g;

            // Extract all numbers
            var numbers = [];
            var m;
            while ((m = digitPattern.exec(englishText)) !== null) {
              numbers.push(m[1]);
            }

            // Extract all prefixes from original Bengali text
            var prefixes = [];
            var pm;
            while ((pm = prefixPattern.exec(text)) !== null) {
              prefixes.push(pm[0].trim());
            }

            // Build preview rows
            for (var j = 0; j < numbers.length; j++) {
              results.push({
                drawSerialNumber: numbers[j],
                drawSerialNumberSeries: prefixes[j] || '',
                drawPrizeTier: '',
                drawAmount: 0,
                drawMonthYearId: self.selectedDraw.id
              });
            }

            // Deduplicate
            var seen = {};
            self.previewNumbers = results.filter(function (r) {
              var key = r.drawSerialNumber;
              if (seen[key]) return false;
              seen[key] = true;
              return true;
            });

            self.pdfParsing = false;
            self.loading = false;
            if (self.previewNumbers.length === 0) {
              alert('PDF থেকে কোন নম্বর পাওয়া যায়নি।');
            }
          })
          .catch(function (err) {
            self.pdfParsing = false;
            self.loading = false;
            alert('PDF পড়তে ব্যর্থ: ' + err.message);
          });
      };
      reader.readAsArrayBuffer(self.pdfFile);
    },

    switchTab: function (tab) {
      this.drawNumbersTab = tab;
    },

    addManualRow: function () {
      var self = this;
      var num = self.manualDrawNumber.trim();
      if (!num) { alert('সিরিয়াল নম্বর লিখুন'); return; }
      var dup = self.previewNumbers.some(function (p) { return p.drawSerialNumber === num; });
      if (!dup) {
        self.previewNumbers.push({
          drawSerialNumber: num,
          drawSerialNumberSeries: '',
          drawPrizeTier: self.manualPrizeTier,
          drawAmount: Number(self.manualAmount) || 0,
          drawMonthYearId: self.selectedDraw.id
        });
      } else {
        alert('এই নম্বর ইতিমধ্যে প্রিভিউতে আছে');
      }
      self.manualDrawNumber = '';
      // প্রাইজ and টাকা do NOT reset
    },

    confirmDrawNumbers: function () {
      var self = this;
      if (self.previewNumbers.length === 0) { alert('কোন নম্বর নেই'); return; }
      self.confirmBusy = true;
      self.loading = true;
      self.loadingMessage = 'সংরক্ষণ করা হচ্ছে...';

      var batch = db.batch();
      self.previewNumbers.forEach(function (n) {
        var ref = db.collection('drawNumbers').doc();
        batch.set(ref, {
          drawMonthYearId: self.selectedDraw.id,
          drawSerialNumber: n.drawSerialNumber,
          drawSerialNumberSeries: n.drawSerialNumberSeries,
          drawPrizeTier: n.drawPrizeTier,
          drawAmount: Number(n.drawAmount) || 0,
          drawInsertDate: self.getToday(),
          drawUpdateDate: self.getToday(),
          drawInsertBy: self.currentUser.id,
          drawUpdateBy: self.currentUser.id
        });
      });

      batch.commit()
        .then(function () {
          self.confirmBusy = false;
          self.loading = false;
          var count = self.previewNumbers.length;
          self.previewNumbers = [];
          Swal.fire({ icon: 'success', title: count + ' টি নম্বর সফলভাবে সংরক্ষিত হয়েছে!', confirmButtonText: 'OK' });
          self.selectedDraw.drawNumberCount = (self.selectedDraw.drawNumberCount || 0) + count;
        })
        .catch(function (err) {
          self.confirmBusy = false;
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    // ===================== USER DASHBOARD =====================

    loadUserDashboard: function () {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'ড্যাশবোর্ড লোড হচ্ছে...';
      self.currentScreen = 'user-dashboard';

      var userId = self.currentUser.id;

      // Active bonds
      var activePromise = db.collection('userBonds')
        .where('bondUserId', '==', userId)
        .where('bondIsActive', '==', 1)
        .get();

      // Wins
      var winPromise = db.collection('userBonds')
        .where('bondUserId', '==', userId)
        .where('bondIsGotPrize', '==', 1)
        .get();

      // All drawMonthYear
      var drawPromise = db.collection('drawMonthYear').get();

      // All bonds (for pending calculation)
      var allBondsPromise = db.collection('userBonds')
        .where('bondUserId', '==', userId)
        .get();

      var historyPromise = db.collection('drawBondMatchingHistory').get();

      Promise.all([activePromise, winPromise, drawPromise, allBondsPromise, historyPromise])
        .then(function (results) {
          var activeBonds = results[0].size;
          var totalWins = results[1].size;
          var draws = results[2];
          var allBonds = results[3];
          var allHistory = results[4];

          // Count pending draws (draws where not all bonds have matching history)
          var pendingCount = 0;
          var bondsList = [];
          allBonds.forEach(function (doc) { bondsList.push(doc.id); });
          var totalBonds = bondsList.length;

          draws.forEach(function (dDoc) {
            var drawId = dDoc.id;
            // Count how many of user's bonds are in history for this draw
            var matchedCount = 0;
            allHistory.forEach(function (hDoc) {
              var h = hDoc.data();
              if (h.historyDrawMonthYearId === drawId && bondsList.indexOf(h.historyUserBondsId) >= 0) {
                matchedCount++;
              }
            });
            if (matchedCount < totalBonds) {
              pendingCount++;
            }
          });

          self.userDashboard.activeBonds = activeBonds;
          self.userDashboard.totalWins = totalWins;
          self.userDashboard.pendingCount = pendingCount;
          self.loading = false;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    // ===================== USER BONDS =====================

    loadUserBonds: function () {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'বন্ড লোড হচ্ছে...';
      self.currentScreen = 'user-bonds';

      db.collection('userBonds')
        .where('bondUserId', '==', self.currentUser.id)
        .get()
        .then(function (snapshot) {
          self.userBonds = [];
          snapshot.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            self.userBonds.push(d);
          });
          self.userBonds.sort(function (a, b) { return (a.bondDbId || '').localeCompare(b.bondDbId || ''); });
          self.loading = false;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    showAddBondModal: function () {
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

    onLocationInput: function () {
      var self = this;
      var loc = (self.bondForm.bondLabelBankLocation || '').trim();
      if (!loc) { self.bondFormAutoDbId = '—'; return; }
      var prefix = loc.substring(0, 3).toUpperCase();

      db.collection('userBonds')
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
            self.bondFormAutoDbId = prefix + self.padNum(num, 5);
          }
        })
        .catch(function () {
          self.bondFormAutoDbId = prefix + '00001';
        });
    },

    padNum: function (n, len) {
      var s = '' + n;
      while (s.length < len) s = '0' + s;
      return s;
    },

    saveBond: function () {
      var self = this;
      if (!self.bondForm.bondSerialNumber || !self.bondForm.bondLabelDay || !self.bondForm.bondLabelMonth || !self.bondForm.bondLabelYear || !self.bondForm.bondLabelBankLocation) {
        alert('সব ফিল্ড পূরণ করুন');
        return;
      }
      self.bondBusy = true;

      var dateStr = self.bondForm.bondLabelDay + ' ' + self.bondForm.bondLabelMonth + ' ' + self.bondForm.bondLabelYear;
      var seriesFirst = self.bondForm.bondSeriesFirst || '';
      var seriesSecond = self.bondForm.bondSeriesSecond || '';
      var combinedSeries = (seriesFirst + ' ' + seriesSecond).trim();

      var data = {
        bondSerialNumber: self.bondForm.bondSerialNumber,
        bondSerialNumberSequence: combinedSeries,
        bondLabelDay: self.bondForm.bondLabelDay,
        bondLabelMonth: self.bondForm.bondLabelMonth,
        bondLabelYear: self.bondForm.bondLabelYear,
        bondLabelDate: dateStr,
        bondLabelBankName: self.bondForm.bondLabelBankName,
        bondLabelBankLocation: self.bondForm.bondLabelBankLocation,
        bondOwnerName: self.bondForm.bondOwnerName || self.currentUser.userName,
        bondUpdateDate: self.getToday(),
        bondUpdateBy: self.currentUser.id
      };

      if (self.bondForm.isEdit) {
        db.collection('userBonds').doc(self.bondForm.id).update(data)
          .then(function () {
            self.bondBusy = false;
            closeModal('bondModal');
            self.loadUserBonds();
            Swal.fire({ icon: 'success', title: 'বন্ড এডিট করা হয়েছে', confirmButtonText: 'OK' });
          })
          .catch(function (err) {
            self.bondBusy = false;
            alert('Error: ' + err.message);
          });
      } else {
        data.bondUserId = self.currentUser.id;
        data.bondDbId = self.bondFormAutoDbId;
        data.bondOwnerEmail = self.currentUser.userEmail || '';
        data.bondIsActive = 1;
        data.bondIsGotPrize = 0;
        data.bondDrawNumbersId = '';
        data.bondIsEncashThePrize = 0;
        data.bondCashEncashDate = '';
        data.bondInsertDate = self.getToday();
        data.bondInsertBy = self.currentUser.id;

        db.collection('userBonds').add(data)
          .then(function () {
            self.bondBusy = false;
            closeModal('bondModal');
            self.loadUserBonds();
            Swal.fire({
              icon: 'success',
              title: 'বন্ড যোগ করা হয়েছে',
              html: 'বন্ড Db ID: <br><strong style="font-size:1.8em;">' + self.bondFormAutoDbId + '</strong>',
              confirmButtonText: 'OK',
              allowOutsideClick: false,
              allowEscapeKey: false
            });
          })
          .catch(function (err) {
            self.bondBusy = false;
            alert('Error: ' + err.message);
          });
      }
    },

    editBond: function (bond) {
      var parts = (bond.bondSerialNumberSequence || '').split(' ');
      this.bondForm = {
        isEdit: true,
        id: bond.id,
        bondSerialNumber: bond.bondSerialNumber,
        bondSeriesFirst: parts[0] || '',
        bondSeriesSecond: parts[1] || '',
        bondLabelDay: bond.bondLabelDay,
        bondLabelMonth: bond.bondLabelMonth,
        bondLabelYear: bond.bondLabelYear,
        bondLabelBankName: bond.bondLabelBankName,
        bondLabelBankLocation: bond.bondLabelBankLocation,
        bondOwnerName: bond.bondOwnerName || ''
      };
      this.bondFormAutoDbId = bond.bondDbId;
      var el = document.getElementById('bondModal');
      var modal = new bootstrap.Modal(el);
      modal.show();
    },

    deleteBond: function (bond) {
      if (!confirm('বন্ড ' + bond.bondDbId + ' ডিলিট করবেন?')) return;
      var self = this;
      db.collection('userBonds').doc(bond.id).delete()
        .then(function () {
          self.loadUserBonds();
        })
        .catch(function (err) {
          alert('Error: ' + err.message);
        });
    },

    showBondDetail: function (bond) {
      this.bondDetail = bond;
      var el = document.getElementById('bondDetailModal');
      if (el) { var modal = new bootstrap.Modal(el); modal.show(); }
    },

    // ===================== MATCHING =====================

    goToMatch: function () {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'লোড হচ্ছে...';
      self.currentScreen = 'user-match';
      self.matchResults = [];
      self.matchTotal = 0;
      self.selectedMatchDrawId = '';

      var dPromise = db.collection('drawMonthYear').get();
      var wPromise = db.collection('bondWonDetails')
        .where('wonUserId', '==', self.currentUser.id)
        .get();

      Promise.all([dPromise, wPromise])
        .then(function (results) {
          self.drawMonthYearList = [];
          results[0].forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            self.drawMonthYearList.push(d);
          });
          self.drawMonthYearList.sort(function (a, b) {
            var yearDiff = (b.drawYear || '0').localeCompare(a.drawYear || '0');
            if (yearDiff !== 0) return yearDiff;
            return (b.drawMonth || '').localeCompare(a.drawMonth || '');
          });
          self.userWins = [];
          results[1].forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            self.userWins.push(d);
          });
          self.userWins.sort(function (a, b) {
            return (b.wonMatchDate || '').localeCompare(a.wonMatchDate || '');
          });
          self.loading = false;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    matchAll: function () {
      var self = this;
      if (!self.selectedMatchDrawId) return;
      self.matchBusy = true;
      self.loading = true;
      self.loadingMessage = 'ফলাফল যাচাই চলছে...';

      var drawId = self.selectedMatchDrawId;
      var userId = self.currentUser.id;

      // 1. Get active bonds for this user
      var bondsPromise = db.collection('userBonds')
        .where('bondUserId', '==', userId)
        .where('bondIsActive', '==', 1)
        .get();

      // 2. Get draw numbers for this draw
      var drawsPromise = db.collection('drawNumbers')
        .where('drawMonthYearId', '==', drawId)
        .get();

      // 3. Get existing history for this draw + user
      var historyPromise = db.collection('drawBondMatchingHistory')
        .where('historyDrawMonthYearId', '==', drawId)
        .get();

      Promise.all([bondsPromise, drawsPromise, historyPromise])
        .then(function (results) {
          var bonds = [];
          results[0].forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            bonds.push(d);
          });

          var drawNumbers = [];
          results[1].forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            drawNumbers.push(d);
          });

          // Build history set
          var historySet = {};
          results[2].forEach(function (doc) {
            var h = doc.data();
            historySet[h.historyUserBondsId] = true;
          });

          // Filter bonds: only those NOT in history
          var unmatchedBonds = bonds.filter(function (b) {
            return !historySet[b.id];
          });

          if (unmatchedBonds.length === 0) {
            self.loading = false;
            self.matchBusy = false;
            alert('সকল বন্ড ইতিমধ্যে ফলাফল যাচাই হয়ে গেছে।');
            return;
          }

          // Build draw number lookup
          var drawLookup = {};
          drawNumbers.forEach(function (d) {
            drawLookup[d.drawSerialNumber] = d;
          });

          var wins = [];
          var batch = db.batch();

          // Process each unmatched bond
          unmatchedBonds.forEach(function (bond) {
            var matchedDraw = drawLookup[bond.bondSerialNumber];
            if (matchedDraw) {
              // Win!
              wins.push({
                wonBondDbId: bond.bondDbId,
                wonSerialNumber: bond.bondSerialNumber,
                wonSerialNumberSequence: bond.bondSerialNumberSequence,
                wonPrizeTier: matchedDraw.drawPrizeTier,
                wonPrizeAmount: matchedDraw.drawAmount
              });

              // Create won detail doc
              var wonRef = db.collection('bondWonDetails').doc();
              batch.set(wonRef, {
                wonUserId: userId,
                wonBondId: bond.id,
                wonBondDbId: bond.bondDbId,
                wonDrawNumbersId: matchedDraw.id,
                wonSerialNumber: bond.bondSerialNumber,
                wonSerialNumberSequence: bond.bondSerialNumberSequence,
                wonPrizeTier: matchedDraw.drawPrizeTier,
                wonPrizeAmount: Number(matchedDraw.drawAmount) || 0,
                wonMatchDate: self.getToday(),
                wonIsEncashed: 0,
                wonEncashDate: '',
                wonInsertDate: self.getToday(),
                wonUpdateDate: self.getToday(),
                wonInsertBy: userId,
                wonUpdateBy: userId
              });

              // Update bond
              var bondRef = db.collection('userBonds').doc(bond.id);
              batch.update(bondRef, {
                bondIsActive: 0,
                bondIsGotPrize: 1,
                bondDrawNumbersId: matchedDraw.id,
                bondUpdateDate: self.getToday(),
                bondUpdateBy: userId
              });
            }

            // Add history entry
            var histRef = db.collection('drawBondMatchingHistory').doc();
            batch.set(histRef, {
              historyUserBondsId: bond.id,
              historyDrawMonthYearId: drawId,
              historyDate: self.getToday(),
              historyInsertDate: self.getToday(),
              historyInsertBy: userId
            });
          });

          return batch.commit().then(function () {
            return wins;
          });
        })
        .then(function (wins) {
          self.loading = false;
          self.matchBusy = false;
          self.matchResults = wins;
          self.matchTotal = wins.reduce(function (sum, w) { return sum + Number(w.wonPrizeAmount); }, 0);

          // Reload wins
          return db.collection('bondWonDetails')
            .where('wonUserId', '==', userId)
            .get();
        })
        .then(function (snap) {
          self.userWins = [];
          snap.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            self.userWins.push(d);
          });
          self.userWins.sort(function (a, b) {
            return (b.wonMatchDate || '').localeCompare(a.wonMatchDate || '');
          });

          if (self.matchResults.length === 0) {
            alert('কোন ফলাফল যাচাই পাওয়া যায়নি।');
          }
        })
        .catch(function (err) {
          self.loading = false;
          self.matchBusy = false;
          alert('Error: ' + err.message);
        });
    },

    showWins: function () {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'লোড হচ্ছে...';

      db.collection('bondWonDetails')
        .where('wonUserId', '==', self.currentUser.id)
        .get()
        .then(function (snap) {
          self.userWins = [];
          snap.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            self.userWins.push(d);
          });
          self.userWins.sort(function (a, b) {
            return (b.wonMatchDate || '').localeCompare(a.wonMatchDate || '');
          });
          self.loading = false;
          if (self.userWins.length === 0) {
            alert('কোন জয় নেই');
            return;
          }
          // Go to match page (which shows wins)
          self.currentScreen = 'user-match';
          self.selectedMatchDrawId = '';
          self.matchResults = [];
          self.matchTotal = 0;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    encashWin: function (win) {
      if (!confirm('পুরস্কার এনক্যাশ করবেন? (' + this.formatNumber(win.wonPrizeAmount) + ' টাকা)')) return;
      var self = this;
      var today = self.getToday();

      db.collection('bondWonDetails').doc(win.id).update({
        wonIsEncashed: 1,
        wonEncashDate: today,
        wonUpdateDate: today,
        wonUpdateBy: self.currentUser.id
      })
        .then(function () {
          // Also update userBonds
          return db.collection('userBonds').doc(win.wonBondId).update({
            bondIsEncashThePrize: 1,
            bondCashEncashDate: today,
            bondUpdateDate: today,
            bondUpdateBy: self.currentUser.id
          });
        })
        .then(function () {
          // Refresh
          return db.collection('bondWonDetails')
            .where('wonUserId', '==', self.currentUser.id)
            .get();
        })
        .then(function (snap) {
          self.userWins = [];
          snap.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            self.userWins.push(d);
          });
          self.userWins.sort(function (a, b) {
            return (b.wonMatchDate || '').localeCompare(a.wonMatchDate || '');
          });
          Swal.fire({ icon: 'success', title: 'এনক্যাশ সফল হয়েছে!', confirmButtonText: 'OK' });
        })
        .catch(function (err) {
          alert('Error: ' + err.message);
        });
    },

    // ===================== PENDING DRILLDOWN =====================

    showPendingDrilldown: function () {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'লোড হচ্ছে...';
      self.currentScreen = 'pending-drilldown';

      var userId = self.currentUser.id;

      var drawsPromise = db.collection('drawMonthYear').get();
      var bondsPromise = db.collection('userBonds').where('bondUserId', '==', userId).get();
      var historyPromise = db.collection('drawBondMatchingHistory').get();
      var drawNumsPromise = db.collection('drawNumbers').get();

      Promise.all([drawsPromise, bondsPromise, historyPromise, drawNumsPromise])
        .then(function (results) {
          var draws = [];
          results[0].forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            draws.push(d);
          });
          draws.sort(function (a, b) {
            var yearDiff = (b.drawYear || '0').localeCompare(a.drawYear || '0');
            if (yearDiff !== 0) return yearDiff;
            return (b.drawMonth || '').localeCompare(a.drawMonth || '');
          });

          var bonds = [];
          results[1].forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            bonds.push(d);
          });

          var allHistory = [];
          results[2].forEach(function (doc) { allHistory.push(doc.data()); });

          var drawNumsMap = {};
          results[3].forEach(function (doc) {
            var d = doc.data();
            drawNumsMap[d.drawMonthYearId] = (drawNumsMap[d.drawMonthYearId] || 0) + 1;
          });

          var bondIds = bonds.map(function (b) { return b.id; });
          var totalBonds = bondIds.length;

          self.pendingDraws = draws.map(function (d) {
            var matchedCount = 0;
            allHistory.forEach(function (h) {
              if (h.historyDrawMonthYearId === d.id && bondIds.indexOf(h.historyUserBondsId) >= 0) {
                matchedCount++;
              }
            });
            return {
              id: d.id,
              drawNumber: d.drawNumber,
              drawMonth: d.drawMonth,
              drawYear: d.drawYear,
              totalDrawCount: drawNumsMap[d.id] || 0,
              totalBondCount: totalBonds,
              pendingCount: totalBonds - matchedCount
            };
          });

          self.loading = false;
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    showPendingDetails: function (draw) {
      var self = this;
      self.loading = true;
      self.loadingMessage = 'লোড হচ্ছে...';
      self.currentScreen = 'pending-details';
      self.pendingDetailDraw = draw;

      var userId = self.currentUser.id;

      db.collection('userBonds').where('bondUserId', '==', userId).get()
        .then(function (snap) {
          var bonds = [];
          snap.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            bonds.push(d);
          });
          bonds.sort(function (a, b) { return (a.bondDbId || '').localeCompare(b.bondDbId || ''); });
          return bonds;
        })
        .then(function (bonds) {
          return db.collection('drawBondMatchingHistory')
            .where('historyDrawMonthYearId', '==', draw.id)
            .get()
            .then(function (hSnap) {
              var historySet = {};
              hSnap.forEach(function (doc) {
                var h = doc.data();
                historySet[h.historyUserBondsId] = true;
              });

              self.pendingDetailBonds = bonds.map(function (b) {
                b.drawDone = !!historySet[b.id];
                return b;
              });

              self.loading = false;
            });
        })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    // ===================== BOND REJECT =====================

    showRejectBondModal: function (bond) {
      this.rejectFormBond = bond;
      this.rejectFormReason = '';
      var el = document.getElementById('rejectModal');
      var modal = new bootstrap.Modal(el);
      modal.show();
    },

    confirmRejectBond: function () {
      var self = this;
      if (!self.rejectFormReason.trim()) {
        alert('রিজেক্টের কারণ লিখুন');
        return;
      }
      self.loading = true;
      self.loadingMessage = 'রিজেক্ট করা হচ্ছে...';
      db.collection('userBonds').doc(self.rejectFormBond.id).update({
        bondIsActive: 0,
        bondRejectReason: self.rejectFormReason.trim(),
        bondUpdateDate: self.getToday(),
        bondUpdateBy: self.currentUser.id
      })
          .then(function () {
            self.loading = false;
            closeModal('rejectModal');
            self.loadUserBonds();
            Swal.fire({ icon: 'success', title: 'বন্ড রিজেক্ট করা হয়েছে', confirmButtonText: 'OK' });
          })
        .catch(function (err) {
          self.loading = false;
          alert('Error: ' + err.message);
        });
    },

    // ===================== END METHODS =====================
  }
});

// ===================== GLOBAL HELPERS =====================
function closeModal(id) {
  var el = document.getElementById(id);
  var modal = bootstrap.Modal.getInstance(el);
  if (modal) modal.hide();
}
