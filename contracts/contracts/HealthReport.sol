// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract HealthReport {
    struct Report {
        address wallet;
        uint16 score;
        bytes32 reportHash;
        bytes32 portfolioHash;
        uint64 timestamp;
        address agent;
    }

    mapping(address => Report[]) public reports;
    mapping(address => bool) public isAgent;
    address public owner;

    event ReportPublished(
        address indexed wallet,
        uint16 score,
        bytes32 reportHash,
        bytes32 portfolioHash,
        uint64 timestamp,
        address agent
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    modifier onlyAgent() {
        require(isAgent[msg.sender], "not agent");
        _;
    }

    constructor() {
        owner = msg.sender;
        isAgent[msg.sender] = true;
    }

    function setAgent(address agent, bool allowed) external onlyOwner {
        isAgent[agent] = allowed;
    }

    function publishReport(
        address wallet,
        uint16 score,
        bytes32 reportHash,
        bytes32 portfolioHash
    ) external onlyAgent {
        Report memory report = Report({
            wallet: wallet,
            score: score,
            reportHash: reportHash,
            portfolioHash: portfolioHash,
            timestamp: uint64(block.timestamp),
            agent: msg.sender
        });

        reports[wallet].push(report);
        emit ReportPublished(wallet, score, reportHash, portfolioHash, uint64(block.timestamp), msg.sender);
    }

    function getLatestReport(address wallet) external view returns (Report memory) {
        uint256 count = reports[wallet].length;
        require(count > 0, "no reports");
        return reports[wallet][count - 1];
    }

    function getReportCount(address wallet) external view returns (uint256) {
        return reports[wallet].length;
    }
}
