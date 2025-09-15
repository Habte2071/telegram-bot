const User = require('../models/user');
const AbsenceRequest = require('../models/absenceRequest');
const ReportService = require('../services/reportService');
const Telegram = require('../services/telegramService');

class AdminController {
  static async generateReport(chatId, text) {
    const user = await User.findByTelegramId(chatId);
    if (!user || user.role !== 'admin') return Telegram.sendMessage(chatId, 'Admin only');
    
    const period = text.replace('/report', '').trim() || 'daily';
    let rep;
    
    switch (period) {
      case 'daily': rep = await ReportService.generateDailyReport(); break;
      case 'weekly': rep = await ReportService.generateWeeklyReport(); break;
      case 'monthly': rep = await ReportService.generateMonthlyReport(); break;
      default: return Telegram.sendMessage(chatId, 'Try: daily / weekly / monthly');
    }
    
    await Telegram.sendMessage(chatId, rep);
  }

  static async viewPendingRequests(chatId) {
    const user = await User.findByTelegramId(chatId);
    if (!user || user.role !== 'admin') return Telegram.sendMessage(chatId, 'Admin only');
    
    const list = await AbsenceRequest.getPendingRequests();
    if (!list.length) return Telegram.sendMessage(chatId, 'No pending requests.');
    
    let msg = 'Pending requests:\n';
    list.forEach(r => {
      msg += `\n#${r.id}  ${r.name} (${r.unique_id})  ${r.start_date} → ${r.end_date}\n`;
      msg += `Reason: ${r.reason}\n`;
      msg += `/approve_${r.id}  /reject_${r.id}\n`;
    });
    
    await Telegram.sendMessage(chatId, msg);
  }

  static async approveRequest(chatId, text) {
    const user = await User.findByTelegramId(chatId);
    if (!user || user.role !== 'admin') return Telegram.sendMessage(chatId, 'Admin only');
    
    const id = text.replace('/approve', '').trim();
    if (!id) return Telegram.sendMessage(chatId, '/approve ID');
    
    const req = await AbsenceRequest.findById(id);
    if (!req) return Telegram.sendMessage(chatId, 'Request not found');
    
    await AbsenceRequest.updateStatus(id, 'approved', user.id);
    await Telegram.sendMessage(req.user_id, 'Your absence request has been approved ✅');
    await Telegram.sendMessage(chatId, `Request #${id} approved.`);
  }

  static async rejectRequest(chatId, text) {
    const user = await User.findByTelegramId(chatId);
    if (!user || user.role !== 'admin') return Telegram.sendMessage(chatId, 'Admin only');
    
    const id = text.replace('/reject', '').trim();
    if (!id) return Telegram.sendMessage(chatId, '/reject ID');
    
    const req = await AbsenceRequest.findById(id);
    if (!req) return Telegram.sendMessage(chatId, 'Request not found');
    
    await AbsenceRequest.updateStatus(id, 'rejected', user.id);
    await Telegram.sendMessage(req.user_id, 'Your absence request has been rejected ❌');
    await Telegram.sendMessage(chatId, `Request #${id} rejected.`);
  }
}

module.exports = AdminController;