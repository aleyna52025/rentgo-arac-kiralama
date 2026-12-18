import { ProsePage, Section } from './StaticPage'
import { tx } from '../../i18n'

export function Terms() {
  return (
    <ProsePage title={tx('Kiralama Koşulları')} description={tx('Araç kiralama hizmetimizden yararlanırken geçerli olan şartlar.')} updated={tx('Ekim 2026')}>
      <Section title={tx('1. Kiracı şartları')}>
        <ul>
          <li>{tx('Hesap oluşturmak için en az')} <strong>{tx('18 yaşında')}</strong> {tx('olmak gerekir.')}</li>
          <li>{tx('Her araç kategorisinin asgari sürücü yaşı ve ehliyet süresi vardır (örneğin Premium: 25 yaş, 5 yıllık ehliyet). Bu şartlar kiralama')} <strong>{tx('başlangıç tarihine')}</strong> {tx('göre denetlenir.')}</li>
          <li>{tx('Rezervasyon sırasında profilinizdeki doğum ve ehliyet tarihi bilgilerinin doğru olması gerekir.')}</li>
        </ul>
      </Section>
      <Section title={tx('2. Rezervasyon ve onay')}>
        <p>{tx('Rezervasyon talebiniz önce')} <strong>{tx('Beklemede')}</strong> {tx('durumuna alınır. Personelimizin onayıyla')} <strong>{tx('Onaylandı')}</strong> {tx('olur, araç teslim edildiğinde')} <strong>{tx('Teslim Edildi')}</strong>{tx(', iade alındığında')} <strong>{tx('Tamamlandı')}</strong> {tx('durumuna geçer. Aynı araç için çakışan talepler onay aşamasında yeniden denetlenir; müsait olmayan araç onaylanamaz.')}</p>
      </Section>
      <Section title={tx('3. Fiyatlandırma')}>
        <p>{tx('Kira bedeli, süreniz için günlük, haftalık ve aylık paketlerin en uygun kombinasyonuyla hesaplanır. Ek hizmetler günlük ücretle eklenir; kupon indirimi toplam tutardan düşülür. Toplam tutar sunucu tarafından belirlenir ve ödeme öncesinde gösterilir.')}</p>
      </Section>
      <Section title={tx('4. İptal ve değişiklik')}>
        <ul>
          <li>{tx('“Beklemede” durumundaki rezervasyonun tarihleri, iade şubesi, ek hizmetleri ve kuponu değiştirilebilir.')}</li>
          <li>{tx('“Beklemede” veya “Onaylandı” durumundaki rezervasyon iptal edilebilir. Araç teslim edildikten sonra iptal yapılamaz.')}</li>
        </ul>
      </Section>
      <Section title={tx('5. Teslim ve iade')}>
        <p>{tx('Araç, rezervasyon başlangıç tarihinde seçilen şubede teslim edilir ve iade şubesinde geri alınır. İade sırasında kilometre ve varsa hasar notu kaydedilir. Aracı iade etmediğiniz süre için ek ücret doğabilir.')}</p>
      </Section>
      <Section title={tx('6. Ödeme')}>
        <p>{tx('Ödeme kredi/banka kartı ile online olarak veya teslimde şubede nakit olarak yapılabilir. Kart numarası ve güvenlik kodu sistemimizde saklanmaz; yalnızca kartın son 4 hanesi işlem kaydında tutulur.')}</p>
      </Section>
      <Section title={tx('7. Sorumluluk')}>
        <p>{tx('Kiracı, aracı trafik kurallarına uygun kullanmakla yükümlüdür. Tam kasko ek hizmeti seçilmediği sürece hasar durumunda sorumluluk kiracıya ait olabilir.')}</p>
      </Section>
    </ProsePage>
  )
}

export function Kvkk() {
  return (
    <ProsePage title={tx('KVKK Aydınlatma Metni')} description={tx('6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında bilgilendirme.')} updated={tx('Ekim 2026')}>
      <Section title={tx('Veri sorumlusu')}>
        <p>{tx('Kişisel verileriniz, veri sorumlusu sıfatıyla RentGo Araç Kiralama A.Ş. tarafından aşağıda açıklanan kapsamda işlenmektedir.')}</p>
      </Section>
      <Section title={tx('İşlenen kişisel veriler')}>
        <ul>
          <li><strong>{tx('Kimlik ve iletişim:')}</strong> {tx('ad, soyad, e-posta, telefon.')}</li>
          <li><strong>{tx('Sürücü bilgileri:')}</strong> {tx('doğum tarihi, ehliyet alım tarihi.')}</li>
          <li><strong>{tx('İşlem bilgileri:')}</strong> {tx('rezervasyonlar, ödeme kayıtları (yalnızca kartın son 4 hanesi), yorumlar, iletişim mesajları.')}</li>
        </ul>
      </Section>
      <Section title={tx('İşleme amaçları ve hukuki sebep')}>
        <p>{tx('Verileriniz; üyelik oluşturma, kiralama sözleşmesinin kurulması ve ifası, sürücü uygunluğunun denetlenmesi, ödeme ve faturalandırma, müşteri destek taleplerinin yanıtlanması amaçlarıyla, sözleşmenin ifası ve hukuki yükümlülük hukuki sebeplerine dayanılarak işlenir.')}</p>
      </Section>
      <Section title={tx('Aktarım ve saklama')}>
        <p>{tx('Verileriniz yasal zorunluluklar dışında üçüncü kişilerle paylaşılmaz. Kart numarası ve CVV bilgileri sistemimizde saklanmaz. Veriler, işleme amacının gerektirdiği süre boyunca saklanır.')}</p>
      </Section>
      <Section title={tx('Haklarınız')}>
        <p>{tx('KVKK’nın 11. maddesi uyarınca verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini veya silinmesini isteme ve işlemeye itiraz etme haklarına sahipsiniz. Taleplerinizi İletişim sayfamız üzerinden iletebilirsiniz.')}</p>
      </Section>
    </ProsePage>
  )
}

export function Privacy() {
  return (
    <ProsePage title={tx('Gizlilik Politikası')} description={tx('Verilerinizi nasıl topladığımız, kullandığımız ve koruduğumuz.')} updated={tx('Ekim 2026')}>
      <Section title={tx('Topladığımız bilgiler')}>
        <p>{tx('Hesap oluştururken ve rezervasyon yaparken verdiğiniz bilgileri topluyoruz. Oturumunuzu yönetmek için tarayıcınızda bir yenileme anahtarı (token) saklanır; bu anahtar çıkış yaptığınızda geçersiz kılınır.')}</p>
      </Section>
      <Section title={tx('Bilgileri nasıl kullanıyoruz')}>
        <ul>
          <li>{tx('Rezervasyonlarınızı oluşturmak ve yönetmek,')}</li>
          <li>{tx('Sürücü şartlarını doğrulamak,')}</li>
          <li>{tx('Size destek vermek ve hizmetimizi geliştirmek.')}</li>
        </ul>
      </Section>
      <Section title={tx('Güvenlik')}>
        <p>{tx('Parolalarınız tek yönlü şifrelenerek saklanır. İletişim güvenli bağlantı üzerinden yapılır. Giriş denemeleri sınırlandırılmıştır ve yetkisiz erişimlere karşı rol tabanlı denetim uygulanır.')}</p>
      </Section>
      <Section title={tx('Çerezler ve yerel depolama')}>
        <p>{tx('Oturumunuzu sürdürmek için yalnızca zorunlu yerel depolama kullanılır. Reklam veya izleme amaçlı çerez kullanılmaz.')}</p>
      </Section>
      <Section title={tx('İletişim')}>
        <p>{tx('Gizlilikle ilgili sorularınız için İletişim sayfamızdaki formu kullanabilirsiniz.')}</p>
      </Section>
    </ProsePage>
  )
}
