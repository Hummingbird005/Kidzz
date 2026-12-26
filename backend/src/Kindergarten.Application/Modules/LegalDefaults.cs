namespace Kindergarten.Application.Modules;

/// <summary>Starting text only. It must be reviewed by a legal adviser before launch.</summary>
internal static class LegalDefaults
{
    public const string Privacy = """
        [Text model – trebuie completat și verificat juridic înainte de publicare.]

        Operatorul datelor este grădinița, cu datele de contact din subsolul paginii.

        Ce date prelucrăm: datele trimise prin formularul de contact (nume, email, telefon, mesaj) și fotografiile sau filmările din activități, publicate numai cu acordul părinților sau tutorilor.

        Scop și temei: răspunsul la solicitări și informarea comunității, pe baza consimțământului.

        Păstrare: mesajele de contact sunt șterse automat după perioada de retenție configurată.

        Drepturile dumneavoastră: acces, rectificare, ștergere, restricționare, opoziție și retragerea consimțământului în orice moment. Puteți depune o plângere la ANSPDCP.
        """;

    public const string Cookies = """
        Site-ul folosește doar cookie-uri strict necesare: autentificarea personalului în zona de administrare și protecția formularelor din aceeași zonă. Vizitatorii site-ului public nu primesc cookie-uri de urmărire sau publicitate.

        Videoclipurile găzduite de YouTube sau Vimeo se încarcă numai după ce apăsați butonul de redare; din acel moment se aplică politica furnizorului respectiv.
        """;
}
