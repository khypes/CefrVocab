export const messages = {
  welcome: (firstName: string) =>
    `Salom, ${firstName}! 👋\n\n` +
    `B2 Words — CEFR lug'atini interval takrorlash (SM-2) bilan yod olish ilovasi.\n` +
    `Rasmli kartalar, kunlik maqsad va streak sizni izchil o'qitadi.\n\n` +
    `Boshlash uchun pastdagi tugmani bosing 👇`,
  openButton: "Ochish",
  help:
    `Buyruqlar:\n` +
    `/start — ilovani ochish\n` +
    `/eslatma_on — kunlik eslatmani yoqish\n` +
    `/eslatma_off — kunlik eslatmani o'chirish\n\n` +
    `Barcha mashqlar «Ochish» tugmasi ichidagi ilovada.`,
  remindersOn: "Kunlik eslatma yoqildi ✅",
  remindersOff: "Kunlik eslatma o'chirildi. Istagan payt /eslatma_on bilan qaytarishingiz mumkin.",
  needStart: "Avval /start ni bosing.",
  reminder: (firstName: string, streak: number, due: number) => {
    const lines = [`${firstName}, bugungi takrorlash vaqti! 📚`];
    if (due > 0) {
      lines.push(`Takrorlash kutayotgan so'zlar: ${due} ta.`);
    }
    if (streak > 0) {
      lines.push(`🔥 ${streak} kunlik streakni saqlab qoling.`);
    } else {
      lines.push("Bugun yangi streak boshlang.");
    }
    return lines.join("\n");
  },
  reminderButton: "Takrorlashni boshlash",
};
