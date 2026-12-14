import type { BackendTlsKey } from "../backendtls.i18n";

export const backendTlsStrings: Record<BackendTlsKey, string> = {
  btVerify: "Vérifier le certificat du backend",
  btVerifyDesc: "Les requêtes ne sont envoyées à un backend HTTPS que si son certificat est émis par une autorité de certification (CA) de confiance et correspond au nom. En cas d'échec, rien n'est envoyé (ni cookies, ni en-tête Authorization) et le visiteur reçoit une erreur 502.",
  btOffWarnTitle: "Le certificat du backend n'est pas vérifié",
  btOffWarn: "La connexion au backend est chiffrée, mais la passerelle ne vérifie pas qu'elle communique avec le bon backend. Ne laissez cette option désactivée que si vous avez confiance dans le réseau entre la passerelle et le backend. Pour un certificat auto-signé, il est plus sûr d'activer la vérification et de coller ce certificat (ou votre CA privée) ci-dessous.",
  btName: "Nom du certificat",
  btNameHint: "Le nom pour lequel le certificat doit être émis (également envoyé comme SNI). Vide : l'hôte de redirection. Renseignez-le lorsque l'hôte de redirection est une adresse IP ou un nom interne absent du certificat.",
  btCa: "Certificat d'autorité de certification de confiance (PEM)",
  btCaHint: "Vide : autorités de certification publiques (le magasin système). Collez une CA privée ou le certificat auto-signé du backend et cet hôte ne fera confiance qu'à celui-ci.",
  ccCertificateTitle: "Certificat non approuvé",
  ccCertificateHint: "Le backend répond en TLS, mais son certificat n'est pas approuvé ou est émis pour un autre nom. Vérifiez le nom du certificat, ou collez votre CA privée ou le certificat auto-signé sous « Certificat d'autorité de certification de confiance ». Si vous avez confiance dans le réseau, vous pouvez désactiver la vérification pour cet hôte.",
};
