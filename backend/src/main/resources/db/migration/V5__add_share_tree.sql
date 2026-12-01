-- Shared examples can be trees too. structure says which; a tree is kept as its levels, "5,3,8,null,4"
-- (or, for the search-tree operations, as the values inserted one by one: "50,30,70").
ALTER TABLE shares ADD COLUMN structure VARCHAR(10) NOT NULL DEFAULT 'chain';
ALTER TABLE shares ADD COLUMN tree VARCHAR(200);
