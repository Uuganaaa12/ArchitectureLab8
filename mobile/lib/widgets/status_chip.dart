import 'package:flutter/material.dart';

String formatPhone(String? phone) {
  if (phone == null) return '—';
  if (phone.startsWith('+976')) return phone.substring(4);
  return phone;
}

Widget statusChip(String status) {
  final colors = {
    'PENDING': Colors.orange,
    'RESPONDING': Colors.blue,
    'RESOLVED': Colors.green,
    'CANCELLED': Colors.grey,
  };
  final labels = {
    'PENDING': 'Хүлээгдэж байна',
    'RESPONDING': 'Очсон',
    'RESOLVED': 'Шийдвэрлэгдсэн',
    'CANCELLED': 'Цуцлагдсан',
  };
  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
    decoration: BoxDecoration(
      color: colors[status] ?? Colors.grey,
      borderRadius: BorderRadius.circular(20),
    ),
    child: Text(
      labels[status] ?? status,
      style: const TextStyle(
          color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
    ),
  );
}
