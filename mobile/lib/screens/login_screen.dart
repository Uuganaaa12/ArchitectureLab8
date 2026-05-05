import 'dart:convert';
import 'package:flutter/material.dart';
import '../core/api.dart';
import '../core/session.dart';

class LoginPage extends StatefulWidget {
  final void Function(Session) onLogin;
  const LoginPage({super.key, required this.onLogin});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _phoneCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();
  bool _otpSent = false, _loading = false;
  String _msg = '';
  bool _isError = false;

  void _show(String msg, {bool error = false}) =>
      setState(() { _msg = msg; _isError = error; });

  Future<void> _requestOtp() async {
    final phone = _phoneCtrl.text.trim();
    if (phone.isEmpty) return;
    setState(() => _loading = true);
    try {
      final res = await Api.post('/auth/request-otp', {'phone': phone});
      if (res.statusCode == 201 || res.statusCode == 200) {
        setState(() => _otpSent = true);
        _show('OTP код илгээгдлээ. Backend консолоос шалгана уу.');
      } else {
        final body = jsonDecode(res.body);
        _show(body['message'] ?? 'Алдаа гарлаа', error: true);
      }
    } catch (e) {
      _show('Холболтын алдаа: $e', error: true);
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _verify() async {
    final phone = _phoneCtrl.text.trim();
    final code = _otpCtrl.text.trim();
    if (phone.isEmpty || code.isEmpty) return;
    setState(() => _loading = true);
    try {
      final res =
          await Api.post('/auth/verify-otp', {'phone': phone, 'code': code});
      if (res.statusCode == 200 || res.statusCode == 201) {
        final data = jsonDecode(res.body);
        final s = Session(
          token: data['accessToken'] ?? '',
          phone: phone,
          role: data['user']?['role'] ?? 'STUDENT',
        );
        await s.save();
        widget.onLogin(s);
      } else {
        _show('OTP буруу байна', error: true);
      }
    } catch (e) {
      _show('Алдаа: $e', error: true);
    } finally {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 440),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(28),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Icon(Icons.emergency_share, size: 72, color: Colors.red),
                const SizedBox(height: 8),
                Text(
                  'SOS Emergency',
                  textAlign: TextAlign.center,
                  style: Theme.of(context)
                      .textTheme
                      .headlineMedium
                      ?.copyWith(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 4),
                Text(
                  'Сургуулийн аюулгүй байдлын систем',
                  textAlign: TextAlign.center,
                  style: Theme.of(context)
                      .textTheme
                      .bodyMedium
                      ?.copyWith(color: Colors.grey),
                ),
                const SizedBox(height: 36),
                TextField(
                  controller: _phoneCtrl,
                  enabled: !_otpSent,
                  decoration: const InputDecoration(
                    labelText: 'Утасны дугаар',
                    hintText: '+97699xxxxxx',
                    prefixIcon: Icon(Icons.phone),
                    border: OutlineInputBorder(),
                  ),
                  keyboardType: TextInputType.phone,
                ),
                const SizedBox(height: 12),
                if (!_otpSent)
                  FilledButton.icon(
                    onPressed: _loading ? null : _requestOtp,
                    icon: _loading
                        ? const SizedBox(
                            width: 18, height: 18,
                            child: CircularProgressIndicator(
                                strokeWidth: 2, color: Colors.white))
                        : const Icon(Icons.send),
                    label: const Text('OTP код авах'),
                  ),
                if (_otpSent) ...[
                  const SizedBox(height: 4),
                  TextField(
                    controller: _otpCtrl,
                    autofocus: true,
                    decoration: const InputDecoration(
                      labelText: '6 оронтой OTP код',
                      prefixIcon: Icon(Icons.lock_outline),
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.number,
                    maxLength: 6,
                  ),
                  FilledButton.icon(
                    onPressed: _loading ? null : _verify,
                    icon: _loading
                        ? const SizedBox(
                            width: 18, height: 18,
                            child: CircularProgressIndicator(
                                strokeWidth: 2, color: Colors.white))
                        : const Icon(Icons.login),
                    label: const Text('Нэвтрэх'),
                  ),
                  TextButton(
                    onPressed: () => setState(() {
                      _otpSent = false;
                      _otpCtrl.clear();
                      _msg = '';
                    }),
                    child: const Text('← Дугаар өөрчлөх'),
                  ),
                ],
                if (_msg.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: _isError
                          ? Colors.red.shade50
                          : Colors.green.shade50,
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(
                          color: _isError
                              ? Colors.red.shade200
                              : Colors.green.shade200),
                    ),
                    child: Text(
                      _msg,
                      style: TextStyle(
                          color: _isError
                              ? Colors.red.shade700
                              : Colors.green.shade700),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _phoneCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }
}
