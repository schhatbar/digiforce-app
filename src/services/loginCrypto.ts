import forge from "node-forge";
import { apiClient } from "@api/client";
import { unwrapApiData } from "@utils/apiResponse";

let cachedPublicKeyPem: string | null = null;

export async function getMobileLoginPublicKey(): Promise<string> {
  if (cachedPublicKeyPem) {
    return cachedPublicKeyPem;
  }

  const response = await apiClient.get<{ publicKey: string }>(
    "/auth/mobile-login-public-key"
  );
  const data = unwrapApiData<{ publicKey: string }>(response.data);
  if (!data.publicKey) {
    throw new Error("Login encryption key unavailable");
  }

  cachedPublicKeyPem = data.publicKey;
  return cachedPublicKeyPem;
}

export async function encryptLoginPayload(
  email: string,
  password: string
): Promise<string> {
  const publicKeyPem = await getMobileLoginPublicKey();
  const publicKey = forge.pki.publicKeyFromPem(publicKeyPem);
  const normalizedEmail = email.trim().toLowerCase();
  const plaintext = JSON.stringify({ email: normalizedEmail, password });

  const encrypted = publicKey.encrypt(plaintext, "RSA-OAEP", {
    md: forge.md.sha256.create(),
    mgf1: { md: forge.md.sha256.create() }
  });

  return forge.util.encode64(encrypted);
}
