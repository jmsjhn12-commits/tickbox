// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title TickboxAnchor
/// @notice Public record of a Tickbox node's receipts. The node groups closed-session receipts into numbered batches
///         and publishes each batch's sha256 Merkle root here, in order. Anyone holding a receipt and its proof
///         (GET /v1/receipts/:id/proof) can recompute the root and compare it with roots(n): once a root is here,
///         nobody, the operator included, can change a receipt in that batch without it showing.
contract TickboxAnchor {
    address public owner;
    address public anchorer;
    uint256 public count;                       // batches anchored so far; batch numbers start at 1
    mapping(uint256 => bytes32) public roots;   // batch number -> Merkle root
    mapping(uint256 => uint256) public sizes;   // batch number -> receipts in it

    event Anchored(uint256 indexed n, bytes32 root, uint256 receipts);
    event AnchorerChanged(address indexed previous, address indexed next);
    event OwnerChanged(address indexed previous, address indexed next);

    error NotOwner();
    error NotAnchorer();
    error OutOfOrder(uint256 expected);
    error Empty();

    constructor(address owner_, address anchorer_) {
        owner = owner_;
        anchorer = anchorer_;
        emit OwnerChanged(address(0), owner_);
        emit AnchorerChanged(address(0), anchorer_);
    }

    /// @notice Publishes batch `n`. Batches go in order with no gaps, and a published root can never be replaced.
    function anchor(uint256 n, bytes32 root, uint256 receipts) external {
        if (msg.sender != anchorer && msg.sender != owner) revert NotAnchorer();
        if (n != count + 1) revert OutOfOrder(count + 1);
        if (root == bytes32(0) || receipts == 0) revert Empty();
        roots[n] = root;
        sizes[n] = receipts;
        count = n;
        emit Anchored(n, root, receipts);
    }

    function setAnchorer(address next) external {
        if (msg.sender != owner) revert NotOwner();
        emit AnchorerChanged(anchorer, next);
        anchorer = next;
    }

    function setOwner(address next) external {
        if (msg.sender != owner) revert NotOwner();
        emit OwnerChanged(owner, next);
        owner = next;
    }
}
