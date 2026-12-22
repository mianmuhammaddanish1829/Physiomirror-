import { jsPDF } from "jspdf";

export default function downloadReport(patient, sessions) {
  const doc = new jsPDF();
  let y = 20;
  const line = (text, size = 11) => {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(size);
    doc.text(text, 14, y);
    y += size * 0.6;
  };

  line("PhysioMirror AI - Session report", 18);
  line(`Patient: ${patient}`, 13);
  line(`Created: ${new Date().toLocaleString()}`);
  y += 6;
  sessions.forEach((s) => {
    line(`${new Date(s.date).toLocaleString()} - ${s.exercise}`, 12);
    const range = s.range ? `, calibrated range ${s.range} deg` : "";
    const pain = s.painBefore !== undefined ? `, pain ${s.painBefore} before / ${s.painAfter} after` : "";
    line(`Reps ${s.reps}, score ${s.score}%${range}${pain}`);
    y += 3;
  });
  y += 4;
  line("Camera-based estimates. Not clinically validated and not a medical diagnosis.", 9);
  doc.save(`physiomirror-${patient.replace(/\W+/g, "-")}.pdf`);
}
