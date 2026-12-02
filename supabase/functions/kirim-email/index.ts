import { createClient } from 'npm:@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@6'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

Deno.serve(async (req) => {
  try {
    const { record } = await req.json() // satu baris dari tabel notifications

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Email penerima = email kampus akun yang bersangkutan
    const { data, error } = await admin.auth.admin.getUserById(record.user_id)
    if (error || !data?.user?.email) {
      return new Response('Penerima tidak ditemukan', { status: 400 })
    }

    const tautan = (Deno.env.get('SITE_URL') ?? '') + (record.link ?? '/')

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: Deno.env.get('GMAIL_USER'),
        pass: Deno.env.get('GMAIL_APP_PASSWORD'),
      },
    })

    await transporter.sendMail({
      from: `UISI Lost&Found <${Deno.env.get('GMAIL_USER')}>`,
      to: data.user.email,
      subject: `${record.judul} - UISI Lost&Found`,
      html: `
        <p>Halo,</p>
        <p><strong>${esc(record.judul)}</strong></p>
        <p>${esc(record.isi ?? '')}</p>
        <p><a href="${tautan}" style="display:inline-block;padding:10px 18px;background:#1e3a8a;color:#fff;border-radius:8px;text-decoration:none">Buka Website</a></p>
        <p style="color:#64748b;font-size:12px">Email otomatis dari UISI Lost&Found.</p>
      `,
    })

    return new Response('terkirim', { status: 200 })
  } catch (e) {
    return new Response(String(e), { status: 500 })
  }
})