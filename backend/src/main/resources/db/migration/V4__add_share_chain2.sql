-- Operations on two chains (merge, concat, equals) share a second chain too, as text: "1,4,6".
ALTER TABLE shares ADD COLUMN chain2 VARCHAR(100);
