import { ProsePage, Section } from './StaticPage'

export function Terms() {
  return (
    <ProsePage title="Kiralama Koşulları" description="Araç kiralama hizmetimizden yararlanırken geçerli olan şartlar." updated="Ekim 2026">
      <Section title="1. Kiracı şartları">
        <ul>
          <li>Hesap oluşturmak için en az <strong>18 yaşında</strong> olmak gerekir.</li>
          <li>Her araç kategorisinin asgari sürücü yaşı ve ehliyet süresi vardır (örneğin Premium: 25 yaş, 5 yıllık ehliyet). Bu şartlar kiralama <strong>başlangıç tarihine</strong> göre denetlenir.</li>
          <li>Rezervasyon sırasında profilinizdeki doğum ve ehliyet tarihi bilgilerinin doğru olması gerekir.</li>
        </ul>
      </Section>
      <Section title="2. Rezervasyon ve onay">
        <p>Rezervasyon talebiniz önce <strong>Beklemede</strong> durumuna alınır. Personelimizin onayıyla <strong>Onaylandı</strong> olur, araç teslim edildiğinde <strong>Teslim Edildi</strong>, iade alındığında <strong>Tamamlandı</strong> durumuna geçer. Aynı araç için çakışan talepler onay aşamasında yeniden denetlenir; müsait olmayan araç onaylanamaz.</p>
      </Section>
      <Section title="3. Fiyatlandırma">
        <p>Kira bedeli, süreniz için günlük, haftalık ve aylık paketlerin en uygun kombinasyonuyla hesaplanır. Ek hizmetler günlük ücretle eklenir; kupon indirimi toplam tutardan düşülür. Toplam tutar sunucu tarafından belirlenir ve ödeme öncesinde gösterilir.</p>
      </Section>
      <Section title="4. İptal ve değişiklik">
        <ul>
          <li>“Beklemede” durumundaki rezervasyonun tarihleri, iade şubesi, ek hizmetleri ve kuponu değiştirilebilir.</li>
          <li>“Beklemede” veya “Onaylandı” durumundaki rezervasyon iptal edilebilir. Araç teslim edildikten sonra iptal yapılamaz.</li>
        </ul>
      </Section>
      <Section title="5. Teslim ve iade">
        <p>Araç, rezervasyon başlangıç tarihinde seçilen şubede teslim edilir ve iade şubesinde geri alınır. İade sırasında kilometre ve varsa hasar notu kaydedilir. Aracı iade etmediğiniz süre için ek ücret doğabilir.</p>
      </Section>
      <Section title="6. Ödeme">
        <p>Ödeme kredi/banka kartı ile online olarak veya teslimde şubede nakit olarak yapılabilir. Kart numarası ve güvenlik kodu sistemimizde saklanmaz; yalnızca kartın son 4 hanesi işlem kaydında tutulur.</p>
      </Section>
      <Section title="7. Sorumluluk">
        <p>Kiracı, aracı trafik kurallarına uygun kullanmakla yükümlüdür. Tam kasko ek hizmeti seçilmediği sürece hasar durumunda sorumluluk kiracıya ait olabilir.</p>
      </Section>
    </ProsePage>
  )
}

export function Kvkk() {
  return (
    <ProsePage title="KVKK Aydınlatma Metni" description="6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında bilgilendirme." updated="Ekim 2026">
      <Section title="Veri sorumlusu">
        <p>Kişisel verileriniz, veri sorumlusu sıfatıyla RentGo Araç Kiralama A.Ş. tarafından aşağıda açıklanan kapsamda işlenmektedir.</p>
      </Section>
      <Section title="İşlenen kişisel veriler">
        <ul>
          <li><strong>Kimlik ve iletişim:</strong> ad, soyad, e-posta, telefon.</li>
          <li><strong>Sürücü bilgileri:</strong> doğum tarihi, ehliyet alım tarihi.</li>
          <li><strong>İşlem bilgileri:</strong> rezervasyonlar, ödeme kayıtları (yalnızca kartın son 4 hanesi), yorumlar, iletişim mesajları.</li>
        </ul>
      </Section>
      <Section title="İşleme amaçları ve hukuki sebep">
        <p>Verileriniz; üyelik oluşturma, kiralama sözleşmesinin kurulması ve ifası, sürücü uygunluğunun denetlenmesi, ödeme ve faturalandırma, müşteri destek taleplerinin yanıtlanması amaçlarıyla, sözleşmenin ifası ve hukuki yükümlülük hukuki sebeplerine dayanılarak işlenir.</p>
      </Section>
      <Section title="Aktarım ve saklama">
        <p>Verileriniz yasal zorunluluklar dışında üçüncü kişilerle paylaşılmaz. Kart numarası ve CVV bilgileri sistemimizde saklanmaz. Veriler, işleme amacının gerektirdiği süre boyunca saklanır.</p>
      </Section>
      <Section title="Haklarınız">
        <p>KVKK’nın 11. maddesi uyarınca verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini veya silinmesini isteme ve işlemeye itiraz etme haklarına sahipsiniz. Taleplerinizi İletişim sayfamız üzerinden iletebilirsiniz.</p>
      </Section>
    </ProsePage>
  )
}

export function Privacy() {
  return (
    <ProsePage title="Gizlilik Politikası" description="Verilerinizi nasıl topladığımız, kullandığımız ve koruduğumuz." updated="Ekim 2026">
      <Section title="Topladığımız bilgiler">
        <p>Hesap oluştururken ve rezervasyon yaparken verdiğiniz bilgileri topluyoruz. Oturumunuzu yönetmek için tarayıcınızda bir yenileme anahtarı (token) saklanır; bu anahtar çıkış yaptığınızda geçersiz kılınır.</p>
      </Section>
      <Section title="Bilgileri nasıl kullanıyoruz">
        <ul>
          <li>Rezervasyonlarınızı oluşturmak ve yönetmek,</li>
          <li>Sürücü şartlarını doğrulamak,</li>
          <li>Size destek vermek ve hizmetimizi geliştirmek.</li>
        </ul>
      </Section>
      <Section title="Güvenlik">
        <p>Parolalarınız tek yönlü şifrelenerek saklanır. İletişim güvenli bağlantı üzerinden yapılır. Giriş denemeleri sınırlandırılmıştır ve yetkisiz erişimlere karşı rol tabanlı denetim uygulanır.</p>
      </Section>
      <Section title="Çerezler ve yerel depolama">
        <p>Oturumunuzu sürdürmek için yalnızca zorunlu yerel depolama kullanılır. Reklam veya izleme amaçlı çerez kullanılmaz.</p>
      </Section>
      <Section title="İletişim">
        <p>Gizlilikle ilgili sorularınız için İletişim sayfamızdaki formu kullanabilirsiniz.</p>
      </Section>
    </ProsePage>
  )
}
