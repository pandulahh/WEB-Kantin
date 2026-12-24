import { Mail, MapPin, Phone } from "lucide-react";
import { getAllSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function KontakPage() {
  const settings = await getAllSettings();

  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-6">
      <div className="rounded-[28px] bg-[#FFFFFF] border border-[#176B45]/12 p-6 sm:p-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#176B45]">Kontak & Lokasi</h1>
        <p className="text-sm sm:text-base text-[#5A6B62]">
          Ada kendala pesanan, pembayaran QRIS, atau ingin menanyakan program titip jualan? Hubungi pengurus {settings.canteen_name}:
        </p>

        <div className="space-y-4">
          <div className="flex items-start gap-3.5 rounded-[18px] bg-white p-4 border border-[#176B45]/10">
            <Phone className="w-5 h-5 text-[#176B45] mt-0.5 shrink-0" strokeWidth={1.75} />
            <div>
              <div className="text-xs font-bold text-[#5A6B62]">WhatsApp Pengurus</div>
              <div className="text-base font-bold text-[#176B45]">{settings.contact_whatsapp}</div>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-[18px] bg-white p-4 border border-[#176B45]/10">
            <Mail className="w-5 h-5 text-[#176B45] mt-0.5 shrink-0" strokeWidth={1.75} />
            <div>
              <div className="text-xs font-bold text-[#5A6B62]">Email Kantin</div>
              <div className="text-base font-bold text-[#176B45]">{settings.contact_email}</div>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-[18px] bg-white p-4 border border-[#176B45]/10">
            <MapPin className="w-5 h-5 text-[#176B45] mt-0.5 shrink-0" strokeWidth={1.75} />
            <div>
              <div className="text-xs font-bold text-[#5A6B62]">Lokasi Pengambilan</div>
              <div className="text-base font-bold text-[#176B45]">{settings.contact_location}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
