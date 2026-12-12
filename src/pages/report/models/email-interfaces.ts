// No sender field: the API takes the reply address from the ID token
export interface Email {
    subject: string;
    text: string;
}