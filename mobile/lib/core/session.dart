import 'package:shared_preferences/shared_preferences.dart';

class Session {
  final String token, phone, role;
  const Session({required this.token, required this.phone, required this.role});

  bool get isResponder =>
      role == 'TEACHER' || role == 'SECURITY_GUARD' || role == 'ADMIN';

  static Future<Session?> load() async {
    final p = await SharedPreferences.getInstance();
    final t = p.getString('t'), ph = p.getString('ph'), r = p.getString('r');
    if (t == null || ph == null || r == null) return null;
    return Session(token: t, phone: ph, role: r);
  }

  Future<void> save() async {
    final p = await SharedPreferences.getInstance();
    await p.setString('t', token);
    await p.setString('ph', phone);
    await p.setString('r', role);
  }

  static Future<void> clear() async {
    final p = await SharedPreferences.getInstance();
    await p.remove('t');
    await p.remove('ph');
    await p.remove('r');
  }
}
