export interface ReceiverResponse {
    id: number;
    name: string;
    transfersCount: number;
    debt: number;
    createdAt: string;
    updatedAt: string;
}

export interface ReceiversListResponse {
    items: ReceiverResponse[];
}
