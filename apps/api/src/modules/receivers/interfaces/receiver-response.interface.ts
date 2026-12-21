export interface ReceiverResponse {
    id: number;
    name: string;
    createdAt: string;
    updatedAt: string;
}

export interface ReceiversListResponse {
    items: ReceiverResponse[];
}
