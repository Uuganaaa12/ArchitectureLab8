import 'dart:convert';
import 'package:http/http.dart' as http;

const backendBases = [
  'http://127.0.0.1:3000',
  'http://localhost:3000',
  'http://10.0.2.2:3000',
];

class Api {
  static Map<String, String> _h(String? token) => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  static Future<http.Response> _try(
      Future<http.Response> Function(String base) fn) async {
    Object? lastErr;
    for (final base in backendBases) {
      try {
        return await fn(base).timeout(const Duration(seconds: 8));
      } catch (e) {
        lastErr = e;
      }
    }
    throw Exception('Backend холбогдсонгүй: $lastErr');
  }

  static Future<http.Response> post(String path, Object body,
          {String? token}) =>
      _try((b) => http.post(Uri.parse('$b$path'),
          headers: _h(token), body: jsonEncode(body)));

  static Future<http.Response> patch(String path, Object body,
          {String? token}) =>
      _try((b) => http.patch(Uri.parse('$b$path'),
          headers: _h(token), body: jsonEncode(body)));

  static Future<http.Response> get(String path, {String? token}) =>
      _try((b) => http.get(Uri.parse('$b$path'), headers: _h(token)));
}
