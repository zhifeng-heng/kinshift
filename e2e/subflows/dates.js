// Today's and nearby dates as YYYY-MM-DD in the device's local time, for day-<date> test IDs.
function iso(d) {
  var m = String(d.getMonth() + 1); if (m.length < 2) m = '0' + m;
  var day = String(d.getDate()); if (day.length < 2) day = '0' + day;
  return d.getFullYear() + '-' + m + '-' + day;
}
var now = new Date();
output.today = iso(now);
var t1 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
output.tomorrow = iso(t1);
output.tomorrowInMonth = String(t1.getMonth() === now.getMonth());
output.fifth = iso(new Date(now.getFullYear(), now.getMonth(), 5));
