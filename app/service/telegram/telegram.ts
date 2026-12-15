import Api from "../Api/api";

export type TelegramStatus = {
    configured: boolean;
    linked: boolean;
};

export async function getTelegramStatus(): Promise<TelegramStatus> {
    const response = await Api.get<TelegramStatus>("/telegram/status");
    return response.data;
}

/** Returns the t.me deep link that connects this account's Telegram chat. */
export async function createTelegramLink(): Promise<string> {
    const response = await Api.post<{ url: string }>("/telegram/link");
    return response.data.url;
}

export async function disconnectTelegram(): Promise<void> {
    await Api.delete("/telegram/link");
}
