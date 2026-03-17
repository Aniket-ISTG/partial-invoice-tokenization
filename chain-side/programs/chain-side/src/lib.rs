use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer, MintTo, Burn};

declare_id!("C9g1UBrZL1bWJhTaQXdmFjzsjZsjKrKMDdNfro3bvX5A");

#[program]
pub mod invoice_tokenization {
    use super::*;

    pub fn create_invoice(
        ctx: Context<CreateInvoice>,
        total_amount: u64,
        tokenize_amount: u64,
        discount_percentage: u8,
        buyer_wallet: Pubkey,
        due_days: u32,
        token_mint: Pubkey,
    ) -> Result<()> {
        require!(
            tokenize_amount > 0 && tokenize_amount <= total_amount,
            InvoiceError::InvalidAmount
        );

        let invoice = &mut ctx.accounts.invoice;
        let counter = &mut ctx.accounts.counter;
        let clock = Clock::get()?;

        let current_invoice_number = counter.count;
        counter.count += 1;

        invoice.owner = ctx.accounts.msme.key();
        invoice.buyer_wallet = buyer_wallet;
        invoice.total_amount = total_amount;
        invoice.tokenized_amount = tokenize_amount;
        invoice.non_tokenized_amount = total_amount - tokenize_amount;
        invoice.discount = discount_percentage;
        invoice.created_at = clock.unix_timestamp;
        invoice.due_date = clock.unix_timestamp + (due_days as i64 * 86400);
        invoice.is_verified = false;
        invoice.is_settled = false;
        invoice.tokens_sold = 0;
        invoice.settlement_amount = 0;
        invoice.token_mint = token_mint;
        invoice.bump = ctx.bumps.invoice;
        invoice.invoice_number = current_invoice_number;

        emit!(InvoiceCreated {
            invoice_address: invoice.key(),
            owner: invoice.owner,
            total_amount,
            tokenize_amount,
            buyer_wallet,
            timestamp: clock.unix_timestamp,
            invoice_number: current_invoice_number,
            token_mint,
        });

        Ok(())
    }

    pub fn verify_invoice(ctx: Context<VerifyInvoice>) -> Result<()> {
        let invoice = &mut ctx.accounts.invoice;

        require!(
            ctx.accounts.buyer.key() == invoice.buyer_wallet,
            InvoiceError::Unauthorized
        );

        require!(!invoice.is_verified, InvoiceError::AlreadyVerified);

        invoice.is_verified = true;

        let clock = Clock::get()?;
        emit!(InvoiceVerified {
            invoice_address: invoice.key(),
            verified_by: ctx.accounts.buyer.key(),
            timestamp: clock.unix_timestamp,
        });

        Ok(())
    }

    pub fn buy_tokens(
        ctx: Context<BuyTokens>,
        token_amount: u64,
    ) -> Result<()> {
        // Check requirements first
        {
            let invoice = &ctx.accounts.invoice;
            require!(invoice.is_verified, InvoiceError::InvoiceNotVerified);
            require!(!invoice.is_settled, InvoiceError::AlreadySettled);

            let tokens_remaining = invoice.tokenized_amount - invoice.tokens_sold;
            require!(
                token_amount <= tokens_remaining,
                InvoiceError::NotEnoughTokens
            );
        }

        // Transfer USDC from investor to MSME
        let transfer_to_msme = Transfer {
            from: ctx.accounts.investor_usdc.to_account_info(),
            to: ctx.accounts.msme_usdc.to_account_info(),
            authority: ctx.accounts.investor.to_account_info(),
        };

        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                transfer_to_msme,
            ),
            token_amount,
        )?;

        // Get invoice data for seeds
        let invoice = &ctx.accounts.invoice;
        let owner = invoice.owner;
        let invoice_number = invoice.invoice_number;
        let bump = invoice.bump;

        // Mint tokens to investor using MSME as authority
        let mint_to_investor = MintTo {
            mint: ctx.accounts.token_mint.to_account_info(),
            to: ctx.accounts.investor_tokens.to_account_info(),
            authority: ctx.accounts.msme.to_account_info(),
        };

        token::mint_to(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                mint_to_investor,
            ),
            token_amount,
        )?;

        // Update invoice
        let invoice = &mut ctx.accounts.invoice;
        invoice.tokens_sold += token_amount;

        let clock = Clock::get()?;
        emit!(TokensPurchased {
            invoice_address: invoice.key(),
            investor: ctx.accounts.investor.key(),
            tokens_amount: token_amount,
            timestamp: clock.unix_timestamp,
        });

        Ok(())
    }

    pub fn settle_invoice(
        ctx: Context<SettleInvoice>,
        settlement_amount: u64,
    ) -> Result<()> {
        let invoice = &mut ctx.accounts.invoice;

        require!(
            ctx.accounts.buyer.key() == invoice.buyer_wallet,
            InvoiceError::Unauthorized
        );

        require!(!invoice.is_settled, InvoiceError::AlreadySettled);

        let clock = Clock::get()?;
        require!(
            clock.unix_timestamp >= invoice.due_date,
            InvoiceError::PaymentTooEarly
        );

        require!(
            settlement_amount >= invoice.total_amount,
            InvoiceError::InsufficientPayment
        );

        // Transfer from buyer to escrow
        let transfer_to_escrow = Transfer {
            from: ctx.accounts.buyer_usdc.to_account_info(),
            to: ctx.accounts.escrow.to_account_info(),
            authority: ctx.accounts.buyer.to_account_info(),
        };

        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                transfer_to_escrow,
            ),
            settlement_amount,
        )?;

        invoice.is_settled = true;
        invoice.settlement_amount = settlement_amount;

        emit!(InvoiceSettled {
            invoice_address: invoice.key(),
            settlement_amount,
            timestamp: clock.unix_timestamp,
        });

        Ok(())
    }

    pub fn claim(ctx: Context<Claim>) -> Result<()> {
        let invoice = &ctx.accounts.invoice;

        require!(invoice.is_settled, InvoiceError::InvoiceNotSettled);
        require!(invoice.settlement_amount > 0, InvoiceError::NoSettlementAmount);

        let investor_tokens = ctx.accounts.investor_tokens.amount;
        require!(investor_tokens > 0, InvoiceError::NoTokens);

        // Calculate payout
        let payout = (investor_tokens as u128
            * invoice.total_amount as u128
            / invoice.tokenized_amount as u128) as u64;

        require!(payout > 0, InvoiceError::InvalidCalculation);

        let owner = invoice.owner;
        let invoice_number = invoice.invoice_number;
        let bump = invoice.bump;

        // Transfer from escrow to investor
        let seeds = &[
            b"invoice",
            owner.as_ref(),
            &invoice_number.to_le_bytes(),
            &[bump],
        ];
        let signer = &[&seeds[..]];

        let transfer_to_investor = Transfer {
            from: ctx.accounts.escrow.to_account_info(),
            to: ctx.accounts.investor_usdc.to_account_info(),
            authority: ctx.accounts.invoice.to_account_info(),
        };

        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                transfer_to_investor,
                signer,
            ),
            payout,
        )?;

        // Burn investor's tokens
        let burn_tokens = Burn {
            mint: ctx.accounts.token_mint.to_account_info(),
            from: ctx.accounts.investor_tokens.to_account_info(),
            authority: ctx.accounts.investor.to_account_info(),
        };

        token::burn(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                burn_tokens,
            ),
            investor_tokens,
        )?;

        emit!(ClaimSettled {
            invoice_address: invoice.key(),
            investor: ctx.accounts.investor.key(),
            payout,
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn claim_non_tokenized(ctx: Context<ClaimNonTokenized>) -> Result<()> {
        let invoice = &ctx.accounts.invoice;

        require!(
            ctx.accounts.msme.key() == invoice.owner,
            InvoiceError::Unauthorized
        );

        require!(invoice.is_settled, InvoiceError::InvoiceNotSettled);
        require!(
            invoice.non_tokenized_amount > 0,
            InvoiceError::NoNonTokenizedAmount
        );

        let non_tokenized_share = invoice.non_tokenized_amount;
        let owner = invoice.owner;
        let invoice_number = invoice.invoice_number;
        let bump = invoice.bump;

        let seeds = &[
            b"invoice",
            owner.as_ref(),
            &invoice_number.to_le_bytes(),
            &[bump],
        ];
        let signer = &[&seeds[..]];

        let transfer_to_msme = Transfer {
            from: ctx.accounts.escrow.to_account_info(),
            to: ctx.accounts.msme_usdc.to_account_info(),
            authority: ctx.accounts.invoice.to_account_info(),
        };

        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                transfer_to_msme,
                signer,
            ),
            non_tokenized_share,
        )?;

        emit!(NonTokenizedClaimed {
            invoice_address: invoice.key(),
            msme: invoice.owner,
            amount: non_tokenized_share,
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }
}

#[account]
pub struct InvoiceCounter {
    pub count: u64,
}

#[account]
pub struct Invoice {
    pub owner: Pubkey,
    pub buyer_wallet: Pubkey,
    pub token_mint: Pubkey,
    pub total_amount: u64,
    pub tokenized_amount: u64,
    pub non_tokenized_amount: u64,
    pub tokens_sold: u64,
    pub discount: u8,
    pub created_at: i64,
    pub due_date: i64,
    pub is_verified: bool,
    pub is_settled: bool,
    pub settlement_amount: u64,
    pub bump: u8,
    pub invoice_number: u64,
}

#[derive(Accounts)]
#[instruction(total_amount: u64, tokenize_amount: u64)]
pub struct CreateInvoice<'info> {
    #[account(mut)]
    pub msme: Signer<'info>,

    #[account(
        init_if_needed,
        payer = msme,
        space = 8 + 8,
        seeds = [b"invoice_counter", msme.key().as_ref()],
        bump,
    )]
    pub counter: Account<'info, InvoiceCounter>,

    #[account(
        init,
        payer = msme,
        space = 8 + 32 + 32 + 32 + 8 + 8 + 8 + 8 + 1 + 8 + 8 + 1 + 1 + 8 + 1 + 8,
        seeds = [b"invoice", msme.key().as_ref(), &counter.count.to_le_bytes()],
        bump,
    )]
    pub invoice: Account<'info, Invoice>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct VerifyInvoice<'info> {
    pub buyer: Signer<'info>,

    #[account(mut)]
    pub invoice: Account<'info, Invoice>,
}

#[derive(Accounts)]
pub struct BuyTokens<'info> {
    #[account(mut)]
    pub msme: Signer<'info>,

    #[account(mut)]
    pub investor: Signer<'info>,

    #[account(mut)]
    pub invoice: Account<'info, Invoice>,

    #[account(mut)]
    pub token_mint: Account<'info, Mint>,

    /// CHECK: investor USDC account
    #[account(mut)]
    pub investor_usdc: UncheckedAccount<'info>,

    /// CHECK: msme USDC account
    #[account(mut)]
    pub msme_usdc: UncheckedAccount<'info>,

    /// CHECK: investor token account
    #[account(mut)]
    pub investor_tokens: UncheckedAccount<'info>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct SettleInvoice<'info> {
    #[account(mut)]
    pub buyer: Signer<'info>,

    #[account(mut)]
    pub invoice: Account<'info, Invoice>,

    /// CHECK: buyer USDC account
    #[account(mut)]
    pub buyer_usdc: UncheckedAccount<'info>,

    /// CHECK: escrow account
    #[account(mut)]
    pub escrow: UncheckedAccount<'info>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct Claim<'info> {
    #[account(mut)]
    pub investor: Signer<'info>,

    pub invoice: Account<'info, Invoice>,

    #[account(mut)]
    pub token_mint: Account<'info, Mint>,

    #[account(mut)]
    pub investor_tokens: Account<'info, TokenAccount>,

    /// CHECK: escrow account
    #[account(mut)]
    pub escrow: UncheckedAccount<'info>,

    /// CHECK: investor USDC account
    #[account(mut)]
    pub investor_usdc: UncheckedAccount<'info>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ClaimNonTokenized<'info> {
    #[account(mut)]
    pub msme: Signer<'info>,

    pub invoice: Account<'info, Invoice>,

    /// CHECK: escrow account
    #[account(mut)]
    pub escrow: UncheckedAccount<'info>,

    /// CHECK: msme USDC account
    #[account(mut)]
    pub msme_usdc: UncheckedAccount<'info>,

    pub token_program: Program<'info, Token>,
}

#[error_code]
pub enum InvoiceError {
    #[msg("Invalid amount")]
    InvalidAmount,
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("Invoice not verified")]
    InvoiceNotVerified,
    #[msg("Not enough tokens")]
    NotEnoughTokens,
    #[msg("Invoice not settled")]
    InvoiceNotSettled,
    #[msg("No tokens")]
    NoTokens,
    #[msg("Payment too early")]
    PaymentTooEarly,
    #[msg("Insufficient payment")]
    InsufficientPayment,
    #[msg("Already verified")]
    AlreadyVerified,
    #[msg("Already settled")]
    AlreadySettled,
    #[msg("No settlement amount")]
    NoSettlementAmount,
    #[msg("No non-tokenized amount")]
    NoNonTokenizedAmount,
    #[msg("Invalid calculation")]
    InvalidCalculation,
}

#[event]
pub struct InvoiceCreated {
    pub invoice_address: Pubkey,
    pub owner: Pubkey,
    pub total_amount: u64,
    pub tokenize_amount: u64,
    pub buyer_wallet: Pubkey,
    pub timestamp: i64,
    pub invoice_number: u64,
    pub token_mint: Pubkey,
}

#[event]
pub struct InvoiceVerified {
    pub invoice_address: Pubkey,
    pub verified_by: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct TokensPurchased {
    pub invoice_address: Pubkey,
    pub investor: Pubkey,
    pub tokens_amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct InvoiceSettled {
    pub invoice_address: Pubkey,
    pub settlement_amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct ClaimSettled {
    pub invoice_address: Pubkey,
    pub investor: Pubkey,
    pub payout: u64,
    pub timestamp: i64,
}

#[event]
pub struct NonTokenizedClaimed {
    pub invoice_address: Pubkey,
    pub msme: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}