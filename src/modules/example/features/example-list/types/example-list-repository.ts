export interface ExampleListItem {
  readonly id: string;
  readonly title: string;
}

export interface ExampleListItemSet {
  readonly items: readonly ExampleListItem[];
}

export interface ExampleListRepository {
  list(): Promise<ExampleListItemSet>;
}
